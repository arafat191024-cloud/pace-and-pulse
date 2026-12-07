import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LanguageContext'
import { BD_DISTRICTS } from '../data/bdLocations'
import { bdPhone } from '../lib/auth'
import { formatBdt, fieldClass, labelClass } from '../lib/format'
import { areasForDistrict } from '../lib/locations'
import { listCustomerOrders } from '../lib/orders'
import { statusLabel, statusPill } from '../lib/orderDesk'
import { usePageTitle } from '../lib/usePageTitle'

const COPY = {
  en: {
    title: 'Account',
    guest: 'Guest checkout stays open. An account is only for a saved cart, address, and order history.',
    login: 'Log in',
    signup: 'Sign up',
    phoneTab: 'Phone',
    email: 'Email',
    password: 'Password',
    submitLogin: 'Log in',
    submitSignup: 'Create account',
    confirm: 'Check your email to confirm the account, then log in.',
    phoneLabel: 'Mobile number',
    send: 'Send code',
    code: 'SMS code',
    verify: 'Verify and continue',
    otpOff: 'Phone OTP is not enabled on this project. Log in with email, then link your 01XXXXXXXXX number. Orders for that number will show here.',
    profile: 'Saved delivery details',
    name: 'Full name',
    district: 'District',
    upazila: 'Upazila / area',
    address: 'Address',
    save: 'Save',
    saved: 'Saved.',
    orders: 'Order history',
    empty: 'No orders yet for this account or linked number.',
    signOut: 'Sign out',
    shop: 'Continue shopping',
    link: 'Link this number',
  },
  bn: {
    title: 'অ্যাকাউন্ট',
    guest: 'গেস্ট চেকআউট খোলা থাকবে। অ্যাকাউন্ট শুধু কার্ট, ঠিকানা ও অর্ডার ইতিহাসের জন্য।',
    login: 'লগইন',
    signup: 'সাইন আপ',
    phoneTab: 'ফোন',
    email: 'ইমেইল',
    password: 'পাসওয়ার্ড',
    submitLogin: 'লগইন',
    submitSignup: 'অ্যাকাউন্ট খুলুন',
    confirm: 'নিশ্চিত করতে ইমেইল দেখুন, তারপর লগইন করুন।',
    phoneLabel: 'মোবাইল নম্বর',
    send: 'কোড পাঠান',
    code: 'এসএমএস কোড',
    verify: 'যাচাই করে এগিয়ে যান',
    otpOff: 'ফোন OTP চালু নেই। ইমেইলে লগইন করে 01XXXXXXXXX নম্বর যুক্ত করুন। সেই নম্বরের অর্ডার এখানে দেখা যাবে।',
    profile: 'সেভ করা ডেলিভারি তথ্য',
    name: 'পুরো নাম',
    district: 'জেলা',
    upazila: 'উপজেলা / এলাকা',
    address: 'ঠিকানা',
    save: 'সেভ',
    saved: 'সেভ হয়েছে।',
    orders: 'অর্ডার ইতিহাস',
    empty: 'এই অ্যাকাউন্ট বা যুক্ত নম্বরে এখনো কোনো অর্ডার নেই।',
    signOut: 'সাইন আউট',
    shop: 'কেনাকাটা চালিয়ে যান',
    link: 'এই নম্বর যুক্ত করুন',
  },
}

export default function Account() {
  const { lang } = useLang()
  const copy = COPY[lang] || COPY.en
  const { user, loading, profile, signIn, signUp, signOut, sendPhoneOtp, verifyPhoneOtp, saveProfile } = useAuth()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [otpNote, setOtpNote] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [form, setForm] = useState({ full_name: '', phone: '', district: '', upazila: '', address: '' })
  const [orders, setOrders] = useState([])
  const [ordersError, setOrdersError] = useState('')
  usePageTitle(copy.title)

  useEffect(() => {
    if (!profile) return
    setForm({
      full_name: profile.full_name || '',
      phone: profile.phone || '',
      district: profile.district || '',
      upazila: profile.upazila || '',
      address: profile.address || '',
    })
  }, [profile])

  useEffect(() => {
    if (!user) return undefined
    let active = true
    listCustomerOrders(user.id, profile?.phone || '').then((result) => {
      if (!active) return
      setOrders(result.orders)
      setOrdersError(result.error)
    })
    return () => {
      active = false
    }
  }, [user?.id, profile?.phone])

  async function submitEmail(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    setMessage('')
    const result = mode === 'signup' ? await signUp(email, password) : await signIn(email, password)
    setPending(false)
    if (result.error) setError(result.error)
    else if (result.needsConfirm) setMessage(copy.confirm)
  }

  async function submitPhone(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    setOtpNote('')
    const local = bdPhone(phone)
    if (!/^01\d{9}$/.test(local)) {
      setPending(false)
      setError(copy.phoneLabel)
      return
    }
    if (!codeSent) {
      const result = await sendPhoneOtp(local)
      setPending(false)
      if (result.fallback) {
        setOtpNote(copy.otpOff)
        setError(result.error || '')
        return
      }
      if (result.error) {
        setError(result.error)
        return
      }
      setCodeSent(true)
      return
    }
    const result = await verifyPhoneOtp(local, code)
    setPending(false)
    if (result.error) setError(result.error)
  }

  async function save(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    setMessage('')
    const result = await saveProfile({
      full_name: form.full_name.trim(),
      phone: bdPhone(form.phone),
      district: form.district,
      upazila: form.upazila,
      address: form.address.trim(),
    })
    setPending(false)
    if (result.error) setError(result.error)
    else setMessage(copy.saved)
  }

  const areas = areasForDistrict(form.district)

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 md:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Pace & Pulse</p>
      <h1 className="mt-2 text-3xl font-semibold uppercase tracking-tight">{copy.title}</h1>
      <p className="mt-3 max-w-xl text-sm text-neutral-600">{copy.guest}</p>

      {loading ? (
        <p className="mt-8 text-sm text-neutral-500">…</p>
      ) : !user ? (
        <div className="mt-8 max-w-md border border-line bg-white p-5">
          <div className="flex gap-2">
            {[
              ['login', copy.login],
              ['signup', copy.signup],
              ['phone', copy.phoneTab],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id)
                  setError('')
                  setMessage('')
                }}
                className={`border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] ${mode === id ? 'border-ink bg-ink text-white' : 'border-line'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'phone' ? (
            <form onSubmit={submitPhone} className="mt-5 space-y-4">
              <label className="block">
                <span className={labelClass}>{copy.phoneLabel}</span>
                <input value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} inputMode="numeric" placeholder="01XXXXXXXXX" />
              </label>
              {codeSent && (
                <label className="block">
                  <span className={labelClass}>{copy.code}</span>
                  <input value={code} onChange={(event) => setCode(event.target.value)} className={fieldClass} inputMode="numeric" />
                </label>
              )}
              {otpNote && <p className="text-sm text-neutral-600">{otpNote}</p>}
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={pending} className="w-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-60">
                {codeSent ? copy.verify : copy.send}
              </button>
            </form>
          ) : (
            <form onSubmit={submitEmail} className="mt-5 space-y-4">
              <label className="block">
                <span className={labelClass}>{copy.email}</span>
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} required autoComplete="email" />
              </label>
              <label className="block">
                <span className={labelClass}>{copy.password}</span>
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={fieldClass} required minLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
              </label>
              {error && <p className="text-sm text-red-600">{error}</p>}
              {message && <p className="text-sm text-neutral-700">{message}</p>}
              <button type="submit" disabled={pending} className="w-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-60">
                {mode === 'signup' ? copy.submitSignup : copy.submitLogin}
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <form onSubmit={save} className="max-w-md space-y-4 border border-line bg-white p-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em]">{copy.profile}</h2>
            <label className="block">
              <span className={labelClass}>{copy.name}</span>
              <input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} className={fieldClass} />
            </label>
            <label className="block">
              <span className={labelClass}>{copy.phoneLabel}</span>
              <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={fieldClass} inputMode="numeric" placeholder="01XXXXXXXXX" />
            </label>
            <label className="block">
              <span className={labelClass}>{copy.district}</span>
              <select
                value={form.district}
                onChange={(event) => setForm({ ...form, district: event.target.value, upazila: '' })}
                className={fieldClass}
              >
                <option value="">{copy.district}</option>
                {BD_DISTRICTS.map((district) => (
                  <option key={district.en} value={district.en}>
                    {lang === 'bn' ? district.bn : district.en}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelClass}>{copy.upazila}</span>
              <select value={form.upazila} onChange={(event) => setForm({ ...form, upazila: event.target.value })} className={fieldClass}>
                <option value="">{copy.upazila}</option>
                {areas.map((area) => (
                  <option key={area.en} value={area.en}>
                    {lang === 'bn' ? area.bn : area.en}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelClass}>{copy.address}</span>
              <textarea value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} className={fieldClass} rows={3} />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            {message && <p className="text-sm text-neutral-700">{message}</p>}
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={pending} className="bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white disabled:opacity-60">
                {copy.save}
              </button>
              <button type="button" onClick={signOut} className="border border-line px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em]">
                {copy.signOut}
              </button>
            </div>
          </form>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em]">{copy.orders}</h2>
            {ordersError && <p className="mt-3 text-sm text-red-600">{ordersError}</p>}
            {!orders.length && !ordersError && <p className="mt-3 text-sm text-neutral-600">{copy.empty}</p>}
            <ul className="mt-4 space-y-3">
              {orders.map((order) => (
                <li key={order.id || order.order_number} className="border border-line bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{order.order_number}</p>
                    <span className={`px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${statusPill(order.status)}`}>
                      {statusLabel(order.status)}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1 text-sm text-neutral-700">
                    {(order.items || []).map((item, index) => (
                      <li key={`${item.product_title || item.product_name}-${index}`}>
                        {item.product_name || item.product_title} × {item.quantity}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-sm font-semibold">{formatBdt(order.total)}</p>
                </li>
              ))}
            </ul>
          </div>
          <Link to="/shop/all" className="inline-block text-xs font-semibold uppercase tracking-[0.16em] underline">
            {copy.shop}
          </Link>
        </div>
      )}
    </section>
  )
}
