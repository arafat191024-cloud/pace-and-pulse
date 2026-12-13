import { Check, Copy, RefreshCw, ShieldCheck, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../../context/LanguageContext'
import { POLICY_POINTS } from '../../data/policies'
import { DELIVERY_FEES, formatBdt } from '../../lib/format'
import { unpackText } from '../../lib/localeText'

export function TrustBadges() {
  const { t } = useLang()
  const items = [
    { icon: Truck, text: t('cod') },
    { icon: ShieldCheck, text: t('pdCheck') },
    { icon: RefreshCw, text: t('pdExchange') },
  ]
  return (
    <ul className="grid grid-cols-3 gap-2 text-center">
      {items.map((item) => (
        <li key={item.text} className="flex flex-col items-center gap-1.5 rounded-lg bg-studio px-2 py-3">
          <item.icon size={18} strokeWidth={1.6} aria-hidden="true" />
          <span className="text-[11px] font-medium leading-tight">{item.text}</span>
        </li>
      ))}
    </ul>
  )
}

function promoValue(promo) {
  const value = Number(promo.discount_value || 0)
  if (String(promo.discount_type || '').includes('percent')) return `${value}%`
  return formatBdt(value)
}

export function OffersBox({ promos, settings }) {
  const { t } = useLang()
  const [copied, setCopied] = useState('')

  async function copy(code) {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setCopied('')
    }
  }

  const hasThreshold = settings?.threshold_enabled
  if (!hasThreshold && !promos.length) return null

  return (
    <div className="rounded-lg border border-dashed border-gold/60 bg-gold/5 p-3">
      <p className="text-xs font-semibold">{t('availableOffers')}</p>
      <ul className="mt-2 space-y-2 text-[13px] leading-5 text-neutral-800">
        {hasThreshold && <li>🚚 {t('freeDeliveryOver', { amount: formatBdt(settings.threshold_amount) })}</li>}
        {promos.map((promo) => {
          const code = String(promo.code).toUpperCase()
          const min = Number(promo.min_order_amount) > 1 ? t('pdPromoMin', { amount: formatBdt(promo.min_order_amount) }) : ''
          return (
            <li key={promo.code} className="flex items-center justify-between gap-2">
              <span>🏷️ {t('pdPromo', { code, value: promoValue(promo), min })}</span>
              <button
                type="button"
                onClick={() => copy(code)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ink/20 bg-white px-2.5 py-1 text-[11px] font-semibold"
                aria-label={`${t('pdCopy')} ${code}`}
              >
                {copied === code ? <Check size={12} /> : <Copy size={12} />}
                {copied === code ? t('pdCopied') : t('pdCopy')}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function InfoTabs({ product, stock }) {
  const { t, lang } = useLang()
  const [tab, setTab] = useState('description')
  const tabs = [
    ['description', t('pdDescription')],
    ['details', t('pdDetails')],
    ['delivery', t('pdDelivery')],
  ]
  const sizes = [...new Set(product.variants.map((variant) => variant.size))]
  const swatchLabel = product.category === 'watches' ? t('strap') : t('pdColors')

  return (
    <section>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] ${
              tab === id ? 'border-ink text-ink' : 'border-transparent text-neutral-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="py-4 text-sm leading-6 text-neutral-700">
        {tab === 'description' && <p className="whitespace-pre-line">{product.description || t('pdNoDescription')}</p>}
        {tab === 'details' && (
          <dl className="divide-y divide-line rounded-lg border border-line">
            {[
              [t('pdCategory'), t(product.category)],
              [swatchLabel, product.colors.map((color) => color.name).join(', ') || '—'],
              [t('pdSizes'), sizes.join(', ') || '—'],
              [t('pdAvailability'), stock > 0 ? t('pdInStock') : t('pdOutOfStock')],
            ].map(([label, value]) => (
              <div key={label} className="flex gap-4 px-3 py-2.5">
                <dt className="w-28 shrink-0 text-neutral-500">{label}</dt>
                <dd className="font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {tab === 'delivery' && (
          <div className="space-y-3">
            <p>
              <span className="font-semibold text-ink">{t('pdDeliveryCharge')}:</span> {t('inside')} {formatBdt(DELIVERY_FEES.inside_dhaka)} · {t('outside')}{' '}
              {formatBdt(DELIVERY_FEES.outside_dhaka)}
            </p>
            <ul className="space-y-2">
              {POLICY_POINTS.slice(0, 4).map((point) => (
                <li key={point.title.en}>
                  <p className="font-semibold text-ink">{point.title[lang] || point.title.en}</p>
                  <p className="text-[13px] text-neutral-600">{point.body[lang] || point.body.en}</p>
                </li>
              ))}
            </ul>
            <Link to="/policy/return-exchange" className="inline-block text-xs font-semibold underline">
              {t('pdPolicyMore')}
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}

export function BannerStrip({ banners }) {
  const { lang } = useLang()
  const list = (banners || []).filter((banner) => banner.image_url).slice(0, 3)
  if (!list.length) return null
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
      {list.map((banner) => {
        const title = unpackText(banner.title, lang)
        const inner = (
          <div className="relative aspect-[16/7] w-[78vw] shrink-0 snap-start overflow-hidden rounded-lg bg-[#0b0b0b] md:w-auto">
            <img src={banner.image_url} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />
            {title && <p className="absolute bottom-3 left-3 right-3 line-clamp-2 text-sm font-semibold uppercase leading-tight tracking-tight text-white">{title}</p>}
          </div>
        )
        const key = banner.id || banner.image_url
        if (!banner.href) return <div key={key}>{inner}</div>
        return /^https?:\/\//i.test(banner.href) ? (
          <a key={key} href={banner.href}>
            {inner}
          </a>
        ) : (
          <Link key={key} to={banner.href}>
            {inner}
          </Link>
        )
      })}
    </div>
  )
}

export function CompactRelated({ products }) {
  const { t } = useLang()
  if (!products.length) return null
  return (
    <ul className="space-y-2">
      {products.map((item) => (
        <li key={item.id}>
          <Link to={`/product/${item.slug}`} className="flex items-center gap-3 rounded-lg border border-line p-2 hover:border-ink">
            <span className="h-16 w-16 shrink-0 overflow-hidden rounded bg-studio">
              {item.images[0] && <img src={item.images[0]} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}
            </span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-[13px] font-medium leading-snug">{item.name}</span>
              <span className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-sm font-semibold">{formatBdt(item.price)}</span>
                {item.compareAt > item.price && <span className="text-[11px] text-neutral-400 line-through">{formatBdt(item.compareAt)}</span>}
              </span>
            </span>
          </Link>
        </li>
      ))}
      <li>
        <Link to={`/shop/${products[0].category}`} className="block py-1 text-right text-xs font-semibold underline">
          {t('pdSeeAll')}
        </Link>
      </li>
    </ul>
  )
}

// Mobile sticky buy bar, shown once the main buttons scroll out of view.
export function BuyBar({ visible, price, compareAt, disabled, onOrder, onAdd }) {
  const { t } = useLang()
  return (
    <div
      aria-hidden={!visible}
      className={`no-print fixed inset-x-0 bottom-14 z-30 border-t border-line bg-white/95 px-4 py-2.5 backdrop-blur transition-transform duration-200 md:hidden ${
        visible ? 'translate-y-0' : 'pointer-events-none translate-y-[200%]'
      }`}
    >
      <div className="mx-auto flex max-w-md items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold leading-tight">{formatBdt(price)}</p>
          {compareAt > price && <p className="text-[11px] text-neutral-400 line-through">{formatBdt(compareAt)}</p>}
        </div>
        <button type="button" disabled={disabled} onClick={onAdd} tabIndex={visible ? 0 : -1} className="h-11 border border-ink px-3 text-[11px] font-semibold uppercase tracking-[0.1em] disabled:opacity-40">
          {t('addToBag')}
        </button>
        <button type="button" disabled={disabled} onClick={onOrder} tabIndex={visible ? 0 : -1} className="h-11 bg-ink px-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-40">
          {t('pdBuyFor')}
        </button>
      </div>
    </div>
  )
}
