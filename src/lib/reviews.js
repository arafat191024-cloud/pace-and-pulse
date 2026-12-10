import { isUuid } from './format'
import { supabase } from './supabase'

const memoryKey = (productId) => `pp-reviews:${productId}`

function readLocal(productId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(memoryKey(productId)) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocal(productId, reviews) {
  localStorage.setItem(memoryKey(productId), JSON.stringify(reviews))
}

export function reviewSummary(reviews) {
  const count = reviews.length
  const average = count ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / count : 0
  return { count, average }
}

export async function loadReviews(productId) {
  if (!isUuid(productId) || !supabase) return { reviews: readLocal(productId), source: 'local' }
  const result = await supabase
    .from('product_reviews')
    .select('id, product_id, user_id, author_name, rating, body, created_at')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
  if (result.error) {
    if (/product_reviews|schema cache|does not exist|42P01/i.test(result.error.message || '')) {
      return { reviews: readLocal(productId), source: 'local' }
    }
    throw new Error(result.error.message)
  }
  return { reviews: result.data || [], source: 'supabase' }
}

export async function submitReview({ productId, user, name, rating, body }) {
  const review = {
    id: crypto.randomUUID?.() || `${Date.now()}`,
    product_id: productId,
    user_id: user?.id || null,
    author_name: name || user?.email || 'Customer',
    rating: Math.min(5, Math.max(1, Math.round(Number(rating) || 0))),
    body: String(body || '').trim(),
    created_at: new Date().toISOString(),
  }
  if (review.body.length < 2) throw new Error('Write a short review before submitting.')
  if (!user?.id) throw new Error('Sign in with your account before leaving a review.')

  if (!isUuid(productId) || !supabase) {
    const next = [review, ...readLocal(productId).filter((item) => item.user_id !== user.id)]
    writeLocal(productId, next)
    return { review, source: 'local' }
  }

  const result = await supabase.from('product_reviews').upsert(
    {
      product_id: productId,
      user_id: user.id,
      author_name: review.author_name,
      rating: review.rating,
      body: review.body,
    },
    { onConflict: 'product_id,user_id' },
  ).select('id, product_id, user_id, author_name, rating, body, created_at').single()

  if (result.error) {
    if (/product_reviews|schema cache|does not exist|42P01/i.test(result.error.message || '')) {
      const next = [review, ...readLocal(productId).filter((item) => item.user_id !== user.id)]
      writeLocal(productId, next)
      return { review, source: 'local' }
    }
    throw new Error(result.error.message)
  }
  return { review: result.data, source: 'supabase' }
}
