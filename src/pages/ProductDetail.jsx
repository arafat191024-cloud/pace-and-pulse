import { Minus, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CheckoutForm from '../components/CheckoutForm'
import { contentsFor, trackEvent } from '../lib/metaPixel'
import ProductReviews from '../components/ProductReviews'
import ProductCard from '../components/ProductCard'
import SizeGuideModal from '../components/SizeGuideModal'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { imagesFor, sizesFor, stockFor } from '../lib/catalog'
import { loadActivePromos } from '../lib/commerce'
import { discountPercent, formatBdt } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'

function promoValue(promo) {
  const value = Number(promo.discount_value || 0)
  if (String(promo.discount_type || '').includes('percent')) return `${value}%`
  return formatBdt(value)
}

export default function ProductDetail() {
  const { slug } = useParams()
  const { products, loading } = useCatalog()
  const { settings } = useStore()
  const { addItem, openCart } = useCart()
  const { t } = useLang()
  const product = products.find((item) => item.slug === slug) || null
  const [color, setColor] = useState(product?.colors?.[0]?.name || '')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [guideOpen, setGuideOpen] = useState(false)
  const [photo, setPhoto] = useState(0)
  const [promos, setPromos] = useState([])
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const checkoutRef = useRef(null)

  usePageTitle(product?.name || 'Product')

  useEffect(() => {
    let active = true
    loadActivePromos()
      .then((rows) => {
        if (active) setPromos(rows)
      })
      .catch(() => {
        if (active) setPromos([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!product) return
    trackEvent('ViewContent', {
      content_ids: [String(product.id)],
      content_name: product.name,
      content_category: product.category,
      content_type: 'product',
      value: Number(product.price) || 0,
    })
  }, [product?.id])

  useEffect(() => {
    if (!product) return
    setColor(product.colors[0]?.name || product.variants[0]?.color || '')
    setPhoto(0)
    setCheckoutOpen(false)
  }, [product?.id])

  useEffect(() => {
    if (!product) return
    const sizes = sizesFor(product, color)
    const next = sizes.find((item) => stockFor(product, item, color) > 0) || sizes[0] || ''
    setSize(next)
    setQty(1)
  }, [product?.id, color])

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="h-[380px] max-w-md animate-pulse bg-studio" />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold uppercase tracking-tight">Not found</h1>
        <Link to="/shop/all" className="mt-6 inline-block text-sm underline">
          Back to the catalog
        </Link>
      </div>
    )
  }

  const gallery = imagesFor(product, color)
  const sizes = sizesFor(product, color)
  const stock = stockFor(product, size, color)
  const percent = discountPercent(product)
  const swatchLabel = product.category === 'watches' ? t('strap') : t('color')
  const related = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4)
  const line = {
    productId: product.id,
    name: product.name,
    image: gallery[0],
    size,
    color,
    quantity: qty,
    unitPrice: product.price,
  }

  function addToBag() {
    if (stock <= 0) return
    addItem({ ...line, slug: product.slug, maxStock: stock })
    trackEvent('AddToCart', { ...contentsFor([line]), content_name: product.name, value: line.unitPrice * line.quantity })
    openCart()
  }

  function openCheckout() {
    if (stock <= 0) return
    setCheckoutOpen(true)
    window.setTimeout(() => {
      checkoutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 40)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex max-h-[380px] items-center justify-center overflow-hidden bg-studio">
            {gallery[photo] && <img src={gallery[photo]} alt={product.name} className="max-h-[380px] w-full object-contain" />}
          </div>
          {gallery.length > 1 && (
            <div className="mt-2 flex gap-2 overflow-x-auto">
              {gallery.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => setPhoto(index)}
                  className={`h-14 w-14 shrink-0 bg-studio ${photo === index ? 'ring-1 ring-ink' : ''}`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <nav className="text-[11px] text-neutral-500">
            <Link to="/" className="hover:text-ink">
              {t('home')}
            </Link>
            <span> &gt; </span>
            <Link to={`/shop/${product.category}`} className="hover:text-ink">
              {t(product.category)}
            </Link>
            <span> &gt; </span>
            <span className="text-ink">{product.name}</span>
          </nav>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{product.name}</h1>
          <p className="mt-1 text-xs text-neutral-500">
            {t(product.category)}
            {product.badge ? ` · ${product.badge === 'Best Seller' ? t('bestSeller') : product.badge === 'Featured' ? t('featured') : product.badge}` : ''}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="text-xl font-semibold">{formatBdt(product.price)}</p>
            {product.compareAt > product.price && <p className="text-sm text-neutral-400 line-through">{formatBdt(product.compareAt)}</p>}
            {percent > 0 && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-semibold">{t('percentOff', { percent })}</span>}
          </div>
          <p className="mt-3 text-sm leading-6 text-neutral-600">{product.description}</p>

          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{swatchLabel}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.colors.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  onClick={() => {
                    setColor(swatch.name)
                    setPhoto(0)
                  }}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${
                    color === swatch.name ? 'border-ink bg-ink text-white' : 'border-line'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10" style={{ backgroundColor: swatch.hex }} />
                  {swatch.name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{t('size')}</p>
              <button type="button" className="text-xs underline" onClick={() => setGuideOpen(true)}>
                {t('sizeGuide')}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {sizes.map((option) => {
                const optionStock = stockFor(product, option, color)
                const selected = option === size
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={optionStock === 0}
                    onClick={() => setSize(option)}
                    className={`rounded-full border px-3 py-1.5 text-xs disabled:line-through disabled:opacity-40 ${
                      selected ? 'border-ink bg-ink text-white' : 'border-line'
                    }`}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
            <p className={`mt-2 text-xs ${stock > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {stock > 0 ? t('inStock', { count: stock }) : t('soldOut')}
            </p>
          </div>

          <div className="mt-4 flex items-center border border-line w-fit">
            <button type="button" aria-label="Decrease quantity" className="px-3 py-2" onClick={() => setQty((value) => Math.max(1, value - 1))}>
              <Minus size={14} />
            </button>
            <span className="min-w-8 text-center text-sm">{qty}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              className="px-3 py-2"
              onClick={() => setQty((value) => Math.min(stock || 1, value + 1))}
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={stock <= 0}
              onClick={openCheckout}
              className="bg-ink px-3 py-3 text-center text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-40"
            >
              {t('orderCta')}
            </button>
            <button
              type="button"
              disabled={stock <= 0}
              onClick={addToBag}
              className="border border-ink px-3 py-3 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-40"
            >
              {t('addToBag')}
            </button>
          </div>

          <div className="mt-5 border border-line p-3">
            <p className="text-xs font-semibold">{t('availableOffers')}</p>
            <ul className="mt-2 space-y-1.5 text-xs leading-5 text-neutral-700">
              {settings.threshold_enabled && <li>{t('freeDeliveryOver', { amount: formatBdt(settings.threshold_amount) })}</li>}
              {promos.map((promo) => (
                <li key={promo.code}>
                  <span className="font-semibold">{String(promo.code).toUpperCase()}</span>
                  {' · '}
                  {promoValue(promo)}
                  {Number(promo.min_order_amount) > 0 ? ` · ${formatBdt(promo.min_order_amount)}+` : ''}
                </li>
              ))}
              {!settings.threshold_enabled && !promos.length && <li className="text-neutral-500">{t('cod')}</li>}
            </ul>
          </div>
        </div>

        <aside className="lg:col-span-3">
          <h2 className="text-sm font-semibold">{t('moreLike')}</h2>
          {!related.length && <p className="mt-3 text-xs text-neutral-500">{t('catalog')}</p>}
          <ul className="mt-3 space-y-4">
            {related.map((item) => (
              <li key={item.id}>
                <ProductCard product={item} />
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {checkoutOpen && (
        <div id="cod-checkout" ref={checkoutRef} className="mt-10 max-w-xl scroll-mt-24">
          <CheckoutForm items={stock > 0 ? [line] : []} />
        </div>
      )}
      <ProductReviews product={product} />
      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
