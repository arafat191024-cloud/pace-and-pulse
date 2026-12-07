import { Minus, Plus, X } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { formatBdt } from '../lib/format'
import CheckoutForm from './CheckoutForm'
import OfferProgress from './OfferProgress'

export default function CartDrawer() {
  const { items, open, closeCart, setQty, remove, clear } = useCart()
  const { t } = useLang()

  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(event) {
      if (event.key === 'Escape') closeCart()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [open, closeCart])

  const lines = items.map((item) => ({
    productId: item.productId,
    name: item.name,
    image: item.image,
    size: item.size,
    color: item.color,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  }))

  return (
    <>
      <button
        type="button"
        aria-label={t('closeBag')}
        onClick={closeCart}
        className={`no-print fixed inset-0 z-40 bg-black/40 transition ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <aside
        className={`no-print fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em]">{t('bag')}</h2>
          <button type="button" aria-label={t('closeBag')} onClick={closeCart}>
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <OfferProgress />
          {!items.length && <p className="text-sm text-neutral-500">{t('emptyBag')}</p>}
          <ul className="space-y-5">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3">
                <Link to={`/product/${item.slug}`} onClick={closeCart} className="h-24 w-20 shrink-0 bg-studio">
                  {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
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

          {items.length > 0 && (
            <div className="mt-8">
              <div className="mt-6">
                <CheckoutForm
                  id="cart-checkout"
                  hideThreshold
                  items={lines}
                  onSuccess={() => {
                    clear()
                    closeCart()
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
