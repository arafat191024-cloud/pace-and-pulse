import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LanguageContext'
import { fieldClass } from '../lib/format'
import { loadReviews, reviewSummary, submitReview } from '../lib/reviews'

const COPY = {
  en: {
    title: 'Ratings & Reviews',
    empty: 'No reviews yet. Be the first to review this product.',
    prompt: 'Sign in with your account to rate this product.',
    signIn: 'Sign in',
    account: 'Create an account',
    name: 'Name',
    review: 'Your review',
    submit: 'Submit review',
    thanks: 'Thank you. Your review is saved.',
    local: 'Saved on this device until the reviews table is available.',
    average: 'Average',
    reviews: 'reviews',
  },
  bn: {
    title: 'রেটিং ও রিভিউ',
    empty: 'এখনো কোনো রিভিউ নেই। প্রথম রিভিউ আপনি দিন।',
    prompt: 'রেটিং দিতে আপনার অ্যাকাউন্টে সাইন ইন করুন।',
    signIn: 'সাইন ইন',
    account: 'অ্যাকাউন্ট খুলুন',
    name: 'নাম',
    review: 'আপনার রিভিউ',
    submit: 'রিভিউ দিন',
    thanks: 'ধন্যবাদ। আপনার রিভিউ সেভ হয়েছে।',
    local: 'রিভিউ টেবিল চালু না হওয়া পর্যন্ত এটি এই ডিভাইসে সেভ আছে।',
    average: 'গড়',
    reviews: 'রিভিউ',
  },
}

function Stars({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          aria-label={`${star} star`}
          onClick={onChange ? () => onChange(star) : undefined}
          className={`text-lg leading-none ${star <= value ? 'text-gold' : 'text-neutral-300'} ${onChange ? '' : 'cursor-default'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

export default function ProductReviews({ product }) {
  const { lang } = useLang()
  const copy = COPY[lang] || COPY.en
  const { user, profile, signIn } = useAuth()
  const [reviews, setReviews] = useState([])
  const [source, setSource] = useState('supabase')
  const [rating, setRating] = useState(5)
  const [body, setBody] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showSignIn, setShowSignIn] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!product?.id) return undefined
    let active = true
    loadReviews(product.id)
      .then((result) => {
        if (!active) return
        setReviews(result.reviews)
        setSource(result.source)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    return () => {
      active = false
    }
  }, [product?.id])

  useEffect(() => {
    if (profile?.full_name) setName(profile.full_name)
  }, [profile?.full_name])

  const summary = reviewSummary(reviews)

  async function send(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!user) {
      setShowSignIn(true)
      return
    }
    setPending(true)
    try {
      const result = await submitReview({
        productId: product.id,
        user,
        name: name.trim() || profile?.full_name || user.email,
        rating,
        body,
      })
      setReviews((current) => [result.review, ...current.filter((item) => item.user_id !== user.id)])
      setBody('')
      setMessage(result.source === 'local' ? `${copy.thanks} ${copy.local}` : copy.thanks)
      setSource(result.source)
    } catch (err) {
      setError(err.message || 'Could not save the review.')
    } finally {
      setPending(false)
    }
  }

  async function login(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    const result = await signIn(email, password)
    setPending(false)
    if (result.error) setError(result.error)
    else setShowSignIn(false)
  }

  return (
    <section className="mx-auto mt-12 max-w-3xl border-t border-line pt-8">
      <h2 className="text-xl font-semibold tracking-tight">{copy.title}</h2>
      <p className="mt-2 text-sm text-neutral-600">
        {summary.count
          ? `${copy.average} ${summary.average.toFixed(1)} · ${summary.count} ${copy.reviews}`
          : copy.empty}
      </p>
      {summary.count > 0 && (
        <div className="mt-2">
          <Stars value={Math.round(summary.average)} />
        </div>
      )}

      <ul className="mt-6 space-y-4">
        {reviews.map((review) => (
          <li key={review.id} className="border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">{review.author_name || 'Customer'}</p>
              <Stars value={Number(review.rating) || 0} />
            </div>
            <p className="mt-2 text-sm leading-6 text-neutral-700">{review.body}</p>
          </li>
        ))}
      </ul>

      {user ? (
        <form onSubmit={send} className="mt-6 max-w-xl space-y-3">
          <Stars value={rating} onChange={setRating} />
          <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} placeholder={copy.name} />
          <textarea className={fieldClass} rows={4} value={body} onChange={(event) => setBody(event.target.value)} placeholder={copy.review} required />
          {message && <p className="text-sm text-neutral-700">{message}</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={pending} className="bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white disabled:opacity-40">
            {copy.submit}
          </button>
        </form>
      ) : (
        <div className="mt-6 max-w-xl border border-line p-4">
          <p className="text-sm text-neutral-700">{copy.prompt}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowSignIn((current) => !current)} className="bg-ink px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white">
              {copy.signIn}
            </button>
            <Link to="/account" className="border border-line px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em]">
              {copy.account}
            </Link>
          </div>
          {showSignIn && (
            <form onSubmit={login} className="mt-4 space-y-3">
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" className={fieldClass} autoComplete="email" />
              <input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" className={fieldClass} autoComplete="current-password" />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={pending} className="bg-ink px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40">
                {copy.signIn}
              </button>
            </form>
          )}
        </div>
      )}
      {source === 'local' && user && <p className="mt-3 text-xs text-neutral-500">{copy.local}</p>}
    </section>
  )
}
