import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { BD_DISTRICTS } from '../data/bdLocations'
import { fieldClass, formatBdt, labelClass } from '../lib/format'
import { areasForDistrict, zoneForDistrict } from '../lib/locations'
import { orderTotals, placeOrder, rememberOrder } from '../lib/orders'
import { contentsFor, trackEvent } from '../lib/metaPixel'
import PromoField from './PromoField'
import SearchSelect from './SearchSelect'
import ThresholdBar from './ThresholdBar'

const EMPTY = { name: '', phone: '', address: '', district: '', upazila: '' }

export default function CheckoutForm({ items, onSuccess, id = 'cod-checkout', hideThreshold = false }) {
  const navigate = useNavigate()
  const { t, lang } = useLang()
  const { settings } = useStore()
  const { promo, clearPromo } = useCart()
  const { user, profile, saveProfile } = useAuth()
  const [form, setForm] = useState(EMPTY)
  const filled = useRef(false)
  const checkoutTracked = useRef(false)

  useEffect(() => {
    if (!profile || filled.current) return
    if (!profile.full_name && !profile.phone && !profile.address && !profile.district) return
    filled.current = true
    setForm((current) => ({
      name: current.name || profile.full_name || '',
      phone: current.phone || profile.phone || '',
      address: current.address || profile.address || '',
      district: current.district || profile.district || '',
      upazila: current.upazila || profile.upazila || '',
    }))
  }, [profile])
  const [errors, setErrors] = useState({})
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const zone = form.district ? zoneForDistrict(form.district) : 'outside_dhaka'
  const totals = orderTotals(items, zone, { threshold: settings, promo })
  const areaOptions = areasForDistrict(form.district)

  function trackCheckoutStart() {
    if (checkoutTracked.current || !items.length) return
    checkoutTracked.current = true
    trackEvent('InitiateCheckout', { ...contentsFor(items), value: totals.subtotal })
  }

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function validate() {
    const next = {}
    if (form.name.trim().length < 2) next.name = t('nameError')
    if (!/^01\d{9}$/.test(form.phone.trim())) next.phone = t('phoneError')
    if (!form.district) next.district = t('districtError')
    if (!form.upazila) next.upazila = t('upazilaError')
    if (form.address.trim().length < 4) next.address = t('addressError')
    if (!items.length) next.form = t('itemError')
    return next
  }

  async function submit(event) {
    event.preventDefault()
    const next = validate()
    setErrors(next)
    setMessage('')
    if (Object.keys(next).length) return

    setPending(true)
    try {
      if (user) {
        await saveProfile({
          full_name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          district: form.district,
          upazila: form.upazila,
        })
      }
      const order = await placeOrder({
        customer: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          district: form.district,
          upazila: form.upazila,
          zone,
        },
        items,
        promo: totals.promoOff > 0 ? promo : null,
        threshold: settings,
      })
      rememberOrder(order)
      trackEvent(
        'Purchase',
        { ...contentsFor(items), value: Number(order.total) || totals.total },
        {
          eventId: order.order_number,
          user: { phone: form.phone.trim(), name: form.name.trim(), district: form.district },
        },
      )
      clearPromo()
      onSuccess?.(order)
      navigate('/order-success', { state: { order } })
    } catch (error) {
      setMessage(error.message || 'The order could not be saved.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form id={id} onSubmit={submit} onFocusCapture={trackCheckoutStart} className="scroll-mt-24 border border-line bg-white p-5 md:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">{t('cod')}</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">{t('checkoutTitle')}</h2>
      <p className="mt-2 text-sm text-neutral-600">{t('checkoutNote')}</p>
      {!user && (
        <p className="mt-3 text-sm text-neutral-600">
          <Link to="/account" className="font-semibold text-ink underline">
            {t('account')}
          </Link>
        </p>
      )}

      {!hideThreshold && (
        <div className="mt-5">
          <ThresholdBar quote={totals} />
        </div>
      )}
      <div className="mt-4">
        <PromoField subtotal={totals.subtotal} />
      </div>

      <div className="mt-5 space-y-4">
        <label className="block">
          <span className={labelClass}>{t('fullName')}</span>
          <input className={fieldClass} value={form.name} autoComplete="name" onChange={(event) => update('name', event.target.value)} />
          {errors.name && <span className="mt-1 block text-xs text-red-600">{errors.name}</span>}
        </label>
        <label className="block">
          <span className={labelClass}>{t('phone')}</span>
          <input
            className={fieldClass}
            value={form.phone}
            inputMode="numeric"
            autoComplete="tel"
            maxLength={11}
            placeholder="01XXXXXXXXX"
            onChange={(event) => update('phone', event.target.value.replace(/\D/g, '').slice(0, 11))}
          />
          {errors.phone && <span className="mt-1 block text-xs text-red-600">{errors.phone}</span>}
        </label>
        <SearchSelect
          label={t('district')}
          placeholder={t('searchDistrict')}
          emptyLabel={t('noMatches')}
          value={form.district}
          onChange={(value) => setForm((current) => ({ ...current, district: value, upazila: '' }))}
          options={BD_DISTRICTS.map((district) => ({
            value: district.en,
            label: lang === 'bn' ? district.bn : district.en,
            hint: `${district.en} ${district.bn}`,
          }))}
        />
        {errors.district && <span className="-mt-2 block text-xs text-red-600">{errors.district}</span>}
        <SearchSelect
          label={t('upazila')}
          placeholder={form.district ? t('searchUpazila') : t('pickDistrict')}
          emptyLabel={t('noMatches')}
          value={form.upazila}
          onChange={(value) => update('upazila', value)}
          options={areaOptions.map((area) => ({
            value: area.en,
            label: lang === 'bn' ? area.bn : area.en,
            hint: `${area.en} ${area.bn}`,
          }))}
        />
        {errors.upazila && <span className="-mt-2 block text-xs text-red-600">{errors.upazila}</span>}
        <label className="block">
          <span className={labelClass}>{t('street')}</span>
          <textarea
            className={`${fieldClass} min-h-20 resize-y`}
            value={form.address}
            autoComplete="street-address"
            placeholder={t('streetPlaceholder')}
            onChange={(event) => update('address', event.target.value)}
          />
          {errors.address && <span className="mt-1 block text-xs text-red-600">{errors.address}</span>}
        </label>
        <p className="border border-line px-3 py-3 text-sm">
          {form.district
            ? `${zone === 'inside_dhaka' ? t('inside') : t('outside')} · ${totals.fee === 0 ? t('free') : formatBdt(totals.fee)}`
            : t('zoneFromDistrict')}
        </p>
      </div>

      <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-neutral-500">{t('subtotal')}</dt>
          <dd>{formatBdt(totals.subtotal)}</dd>
        </div>
        {totals.promoOff > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-500">{t('promo')}</dt>
            <dd>−{formatBdt(totals.promoOff)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-neutral-500">{t('delivery')}</dt>
          <dd>{totals.fee === 0 ? t('free') : formatBdt(totals.fee)}</dd>
        </div>
        <div className="flex justify-between gap-3 text-base font-semibold">
          <dt>{t('grandTotal')}</dt>
          <dd>{formatBdt(totals.total)}</dd>
        </div>
      </dl>

      {errors.form && <p className="mt-3 text-sm text-red-600">{errors.form}</p>}
      {message && (
        <p role="alert" className="mt-3 border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-700">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !items.length}
        className="mt-5 w-full bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-40"
      >
        {pending ? t('placing') : t('placeOrder')}
      </button>
    </form>
  )
}
