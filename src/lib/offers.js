import { friendlyError, supabase } from './supabase'
import { uploadImageFiles } from './inventory'
import { packText } from './localeText'

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.')
}

export async function loadAllBanners() {
  requireClient()
  const result = await supabase.from('offer_banners').select('*').order('sort_order', { ascending: true })
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data || []
}

export async function setBannerImage(id, image_url) {
  requireClient()
  const result = await supabase.from('offer_banners').update({ image_url }).eq('id', id)
  if (result.error) throw new Error(friendlyError(result.error))
}

export async function saveBanner({ id, title, title_bn, subtitle, subtitle_bn, link_url, image_url, file, sort_order }) {
  requireClient()
  const name = packText(title, title_bn)
  if (!String(title || '').trim()) throw new Error('Banner title is required.')
  const uploaded = file ? await uploadImageFiles([file], 'banners') : []
  const image = uploaded[0] || String(image_url || '').trim()
  if (!image) throw new Error('Add a banner image.')
  const payload = {
    title: name,
    subtitle: packText(subtitle, subtitle_bn),
    link_url: String(link_url || '').trim() || null,
    image_url: image,
  }
  if (id) {
    const result = await supabase.from('offer_banners').update(payload).eq('id', id).select('*').single()
    if (result.error) throw new Error(friendlyError(result.error))
    return result.data
  }
  const result = await supabase
    .from('offer_banners')
    .insert({ ...payload, is_active: true, sort_order: sort_order ?? 0 })
    .select('*')
    .single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}

export async function setBannerActive(id, is_active) {
  requireClient()
  const result = await supabase.from('offer_banners').update({ is_active }).eq('id', id)
  if (result.error) throw new Error(friendlyError(result.error))
}

export async function deleteBanner(id) {
  requireClient()
  const result = await supabase.from('offer_banners').delete().eq('id', id)
  if (result.error) throw new Error(friendlyError(result.error))
}

export async function reorderBanners(banners) {
  requireClient()
  const results = await Promise.all(
    banners.map((banner, index) => supabase.from('offer_banners').update({ sort_order: index }).eq('id', banner.id)),
  )
  const failed = results.find((result) => result.error)
  if (failed?.error) throw new Error(friendlyError(failed.error))
}

export async function loadStoreSettings() {
  requireClient()
  const result = await supabase.from('store_settings').select('*').limit(1).maybeSingle()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}

export async function saveStoreSettings(row) {
  requireClient()
  const amount = Number(row.threshold_amount)
  if (!Number.isFinite(amount) || amount < 0) throw new Error('Threshold amount must be 0 or more.')
  const payload = {
    threshold_enabled: Boolean(row.threshold_enabled),
    threshold_title: row.threshold_title.trim() || 'Free Delivery',
    threshold_amount: amount,
  }
  if (row.low_stock_threshold != null && row.low_stock_threshold !== '') {
    const limit = Number(row.low_stock_threshold)
    if (!Number.isFinite(limit) || limit < 0) throw new Error('Low-stock threshold must be 0 or more.')
    payload.low_stock_threshold = Math.round(limit)
  }
  const result = row.id
    ? await supabase.from('store_settings').update(payload).eq('id', row.id).select('*').single()
    : await supabase.from('store_settings').insert(payload).select('*').single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}

export async function loadPromos() {
  requireClient()
  const result = await supabase.from('promo_codes').select('*').order('code', { ascending: true })
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data || []
}

export async function createPromo(form) {
  requireClient()
  const code = form.code.trim().toUpperCase()
  if (!/^[A-Z0-9]{3,24}$/.test(code)) throw new Error('Code must be 3–24 letters or numbers.')
  const type = form.discount_type === 'fixed' ? 'fixed' : 'percentage'
  const value = Number(form.discount_value)
  if (!Number.isFinite(value) || value <= 0) throw new Error('Discount value must be greater than 0.')
  if (type === 'percentage' && value > 100) throw new Error('Percentage discount cannot be more than 100.')
  const min = form.min_order_amount === '' ? 0 : Number(form.min_order_amount)
  if (!Number.isFinite(min) || min < 0) throw new Error('Minimum order amount must be 0 or more.')
  const payload = {
    code,
    discount_type: type,
    discount_value: value,
    min_order_amount: min,
    expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
    is_active: true,
  }
  const result = await supabase.from('promo_codes').insert(payload).select('*').single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}

export async function setPromoActive(id, is_active) {
  requireClient()
  const result = await supabase.from('promo_codes').update({ is_active }).eq('id', id)
  if (result.error) throw new Error(friendlyError(result.error))
}

export async function deletePromo(id) {
  requireClient()
  const result = await supabase.from('promo_codes').delete().eq('id', id)
  if (result.error) throw new Error(friendlyError(result.error))
}
