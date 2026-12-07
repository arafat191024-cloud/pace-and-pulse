import { Minus, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import OfferProgress from '../components/OfferProgress'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { formatBdt } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'

export default function Cart() {
  const { items, setQty, remove } = useCart()
  const { t } = useLang()
  usePageTitle(t('bag'))

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold uppercase tracking-tight">{t('bag')}</h1>
      <div className="mt-4">
        <OfferProgress />
      </div>
      {!items.length && <p className="mt-8 text-sm text-neutral-500">{t('emptyBag')}</p>}
      <ul className="mt-6 space-y-5">
        {items.map((item) => (
          <li key={item.key} className="flex gap-3 border-b border-line pb-5">
            <Link to={`/product/${item.slug}`} className="h-24 w-20 shrink-0 bg-studio">
              {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link to={`/product/${item.slug}`} className="text-sm font-medium">
                    {item.name}
                  </Link>
                  <p className="mt-1 text-xs text-neutral-500">
                    {item.color} / {item.size}
                  </p>
                </div>
                <p className="text-sm">{formatBdt(item.unitPrice * item.quantity)}</p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center border border-line">
                  <button type="button" aria-label={t('decrease')} className="px-2 py-1" onClick={() => setQty(item.key, item.quantity - 1)}>
                    <Minus size={14} />
                  </button>
                  <span className="min-w-6 text-center text-sm">{item.quantity}</span>
                  <button type="button" aria-label={t('increase')} className="px-2 py-1" onClick={() => setQty(item.key, item.quantity + 1)}>
                    <Plus size={14} />
                  </button>
                </div>
                <button type="button" className="text-xs uppercase tracking-wider text-neutral-500" onClick={() => remove(item.key)}>
                  {t('remove')}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {!!items.length && (
        <Link to="/checkout" className="mt-6 inline-block bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white">
          {t('checkout')}
        </Link>
      )}
    </section>
  )
}
