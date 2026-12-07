import { Link } from 'react-router-dom'
import CheckoutForm from '../components/CheckoutForm'
import OfferProgress from '../components/OfferProgress'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { usePageTitle } from '../lib/usePageTitle'

export default function Checkout() {
  const { items, clear } = useCart()
  const { t } = useLang()
  usePageTitle(t('checkout'))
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
    <section className="mx-auto max-w-xl px-4 py-8">
      <OfferProgress />
      {!items.length ? (
        <div className="mt-8">
          <p className="text-sm text-neutral-500">{t('emptyBag')}</p>
          <Link to="/shop/all" className="mt-4 inline-block text-sm underline">
            {t('shop')}
          </Link>
        </div>
      ) : (
        <div className="mt-4">
          <CheckoutForm id="cart-checkout" items={lines} hideThreshold onSuccess={() => clear()} />
        </div>
      )}
    </section>
  )
}
