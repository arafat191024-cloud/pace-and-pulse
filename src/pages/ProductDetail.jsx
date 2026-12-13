import { Minus, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CheckoutForm from '../components/CheckoutForm'
import { contentsFor, trackEvent } from '../lib/metaPixel'
import ProductReviews from '../components/ProductReviews'
import ProductGrid from '../components/ProductGrid'
import ProductGallery from '../components/product/ProductGallery'
import { BannerStrip, BuyBar, CompactRelated, OffersBox, TrustBadges } from '../components/product/ProductExtras'
import SizeGuideModal from '../components/SizeGuideModal'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { imagesFor, sizesFor, stockFor } from '../lib/catalog'
import { loadActivePromos } from '../lib/commerce'
import { discountPercent, formatBdt } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'

export default function ProductDetail() {
  const { slug } = useParams()
  const { products, loading } = useCatalog()
  const { settings, banners } = useStore()
  const { addItem, openCart } = useCart()
  const { t } = useLang()
  const product = products.find((item) => item.slug === slug) || null
  const [color, setColor] = useState(product?.colors?.[0]?.name || '')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [guideOpen, setGuideOpen] = useState(false)
  const [promos, setPromos] = useState([])
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const checkoutRef = useRef(null)
  const buyRef = useRef(null)
  const [showBar, setShowBar] = useState(false)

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
    setCheckoutOpen(false)
  }, [product?.id])

  useEffect(() => {
    if (!product) return
    const sizes = sizesFor(product, color)
    const next = sizes.find((item) => stockFor(product, item, color) > 0) || sizes[0] || ''
    setSize(next)
    setQty(1)
  }, [product?.id, color])

  useEffect(() => {
    const el = buyRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => {
      setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [product?.id, loading])

  const barVisible = showBar && !checkoutOpen
  useEffect(() => {
    if (barVisible) document.body.dataset.buybar = '1'
    else delete document.body.dataset.buybar
    return () => {
      delete document.body.dataset.buybar
    }
  }, [barVisible])

  if (loading) {
    return (
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:grid-cols-2">
        <div className="aspect-square animate-pulse bg-studio" />
        <div className="space-y-3">
          <div className="h-6 w-3/4 animate-pulse bg-studio" />
          <div className="h-5 w-1/3 animate-pulse bg-studio" />
          <div className="h-24 animate-pulse bg-studio" />
        </div>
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
  const others = products.filter((item) => item.id !== product.id)
  const sameCategory = others.filter((item) => item.category === product.category)
  const related = sameCategory.slice(0, 3)
  const mayLike = [...sameCategory, ...others.filter((item) => item.category !== product.category)].slice(0, 12)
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
    <div className="mx-auto max-w-7xl px-4 py-4 md:py-6">
      <nav className="mb-3 truncate text-[11px] text-neutral-500">
        <Link to="/" className="hover:text-ink">
          {t('home')}
        </Link>
        <span> › </span>
        <Link to={`/shop/${product.category}`} className="hover:text-ink">
          {t(product.category)}
        </Link>
        <span> › </span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-8 lg:col-span-9">
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 md:gap-8">
            <div className="min-w-0">
              <ProductGallery images={gallery} name={product.name} />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl font-semibold leading-tight tracking-tight md:text-3xl">{product.name}</h1>
              <p className="mt-1 text-xs text-neutral-500">
                {t(product.category)}
                {product.badge ? ` · ${product.badge === 'Best Seller' ? t('bestSeller') : product.badge === 'Featured' ? t('featured') : product.badge}` : ''}
              </p>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <p className="text-2xl font-semibold">{formatBdt(product.price)}</p>
                {product.compareAt > product.price && <p className="text-sm text-neutral-400 line-through">{formatBdt(product.compareAt)}</p>}
                {percent > 0 && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-semibold">{t('percentOff', { percent })}</span>}
              </div>
              {product.description && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-neutral-600">{product.description}</p>}

              <div className="mt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{swatchLabel}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colors.map((swatch) => (
                    <button
                      key={swatch.name}
                      type="button"
                      aria-pressed={color === swatch.name}
                      onClick={() => setColor(swatch.name)}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-2 text-xs ${
                        color === swatch.name ? 'border-ink bg-ink text-white' : 'border-line'
                      }`}
                    >
                      <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: swatch.hex }} />
                      {swatch.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{t('size')}</p>
                  <button type="button" className="py-1 text-xs underline" onClick={() => setGuideOpen(true)}>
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
                        aria-pressed={selected}
                        disabled={optionStock === 0}
                        onClick={() => setSize(option)}
                        className={`min-h-10 min-w-12 rounded-full border px-3.5 py-2 text-xs disabled:line-through disabled:opacity-40 ${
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

              <div className="mt-4 flex items-center gap-3">
                <div className="flex items-center border border-line">
                  <button type="button" aria-label="Decrease quantity" className="grid h-11 w-11 place-items-center" onClick={() => setQty((value) => Math.max(1, value - 1))}>
                    <Minus size={14} />
                  </button>
                  <span className="min-w-8 text-center text-sm tabular-nums">{qty}</span>
                  <button type="button" aria-label="Increase quantity" className="grid h-11 w-11 place-items-center" onClick={() => setQty((value) => Math.min(stock || 1, value + 1))}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div ref={buyRef} className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={openCheckout}
                  className="h-12 bg-ink px-3 text-center text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-40"
                >
                  {t('orderCta')}
                </button>
                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={addToBag}
                  className="h-12 border border-ink px-3 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-40"
                >
                  {t('addToBag')}
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <OffersBox promos={promos} settings={settings} />
                <TrustBadges />
              </div>
            </div>
          </div>

          {checkoutOpen && (
            <div id="cod-checkout" ref={checkoutRef} className="max-w-xl scroll-mt-24">
              <CheckoutForm items={stock > 0 ? [line] : []} />
            </div>
          )}

          <ProductReviews product={product} />
          <BannerStrip banners={banners} />
        </div>

        <aside className="hidden lg:sticky lg:top-24 lg:col-span-3 lg:block">
          <h2 className="mb-3 text-sm font-semibold">{t('moreLike')}</h2>
          <CompactRelated products={related} />
        </aside>
      </div>

      {mayLike.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-lg font-semibold uppercase tracking-tight md:text-xl">{t('pdMayLike')}</h2>
          <ProductGrid products={mayLike} loading={false} />
        </section>
      )}

      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <BuyBar
        visible={barVisible}
        price={product.price}
        compareAt={product.compareAt}
        disabled={stock <= 0}
        onOrder={() => {
          setShowBar(false)
          openCheckout()
        }}
        onAdd={addToBag}
      />
    </div>
  )
}
