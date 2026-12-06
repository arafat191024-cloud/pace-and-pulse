import { Minus, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CheckoutForm from '../components/CheckoutForm'
import SizeGuideModal from '../components/SizeGuideModal'
import { useCart } from '../context/CartContext'
import { useCatalog } from '../context/CatalogContext'
import { useLang } from '../context/LanguageContext'
import { imagesFor, sizesFor, stockFor } from '../lib/catalog'
import { formatBdt, savingsAmount } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'

export default function ProductDetail() {
  const { slug } = useParams()
  const { products, loading } = useCatalog()
  const { addItem, openCart } = useCart()
  const { t } = useLang()
  const product = products.find((item) => item.slug === slug) || null
  const [color, setColor] = useState(product?.colors?.[0]?.name || '')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [guideOpen, setGuideOpen] = useState(false)
  const [photo, setPhoto] = useState(0)

  usePageTitle(product?.name || 'Product')

  useEffect(() => {
    if (!product) return
    setColor(product.colors[0]?.name || product.variants[0]?.color || '')
    setPhoto(0)
  }, [product?.id])

  useEffect(() => {
    if (!product) return
    const sizes = sizesFor(product, color)
    const next = sizes.find((item) => stockFor(product, item, color) > 0) || sizes[0] || ''
    setSize(next)
    setQty(1)
  }, [product?.id, color])

  if (loading) {
    return <div className="mx-auto max-w-[1440px] px-4 py-12 md:px-8"><div className="aspect-[4/5] max-w-xl animate-pulse bg-studio" /></div>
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
  const saved = savingsAmount(product)
  const swatchLabel = product.category === 'watches' ? t('strap') : t('color')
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
    openCart()
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8 md:py-12">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <div className="aspect-[4/5] bg-studio">
            {gallery[photo] && (
              <img src={gallery[photo]} alt={product.name} className="h-full w-full object-cover" />
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2">
              {gallery.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => setPhoto(index)}
                  className={`h-20 w-16 bg-studio ${photo === index ? 'ring-1 ring-ink' : ''}`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">{t(product.category)}</p>
          <h1 className="mt-2 text-4xl font-semibold uppercase tracking-tight">{product.name}</h1>
          <div className="mt-4 flex items-center gap-3">
            <p className="text-lg">{formatBdt(product.price)}</p>
            {product.compareAt > product.price && (
              <p className="text-sm text-neutral-400 line-through">{formatBdt(product.compareAt)}</p>
            )}
            {saved > 0 && (
              <span className="bg-ink px-2 py-1 text-[10px] font-semibold tracking-wide text-white">
                {t('save', { amount: formatBdt(saved) })}
              </span>
            )}
            {product.badge && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">
                {product.badge === 'Best Seller' ? t('bestSeller') : product.badge}
              </span>
            )}
          </div>
          <p className="mt-5 max-w-lg text-sm leading-6 text-neutral-600">{product.description}</p>

          <div className="mt-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{swatchLabel}</p>
            <div className="mt-3 flex gap-3">
              {product.colors.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  aria-label={swatch.name}
                  title={swatch.name}
                  onClick={() => {
                    setColor(swatch.name)
                    setPhoto(0)
                  }}
                  className={`h-7 w-7 rounded-full ${color === swatch.name ? 'ring-2 ring-ink ring-offset-2' : 'ring-1 ring-black/15'}`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>
            <p className="mt-2 text-xs text-neutral-500">{color}</p>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{t('size')}</p>
              <button type="button" className="text-xs underline" onClick={() => setGuideOpen(true)}>
                {t('sizeGuide')}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {sizes.map((option) => {
                const optionStock = stockFor(product, option, color)
                const selected = option === size
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={optionStock === 0}
                    onClick={() => setSize(option)}
                    className={`min-w-14 border px-4 py-2 text-sm disabled:line-through disabled:opacity-40 ${
                      selected ? 'border-ink bg-ink text-white' : 'border-line'
                    }`}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-xs text-neutral-500">{stock > 0 ? t('inStock', { count: stock }) : t('soldOut')}</p>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center border border-line">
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
          </div>

          <div className="mt-6 grid gap-3">
            <button
              type="button"
              disabled={stock <= 0}
              onClick={addToBag}
              className="bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-40"
            >
              {t('addToBag')}
            </button>
            <a
              href="#cod-checkout"
              className={`border border-ink px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.18em] ${
                stock <= 0 ? 'pointer-events-none opacity-40' : ''
              }`}
            >
              {t('orderNow')}
            </a>
          </div>
          <p className="mt-4 text-xs leading-5 text-neutral-500">
            Check the product before payment. Unworn pairs can be exchanged for size within 7 days.
          </p>
        </div>
      </div>

      <div className="mt-12 max-w-xl">
        <CheckoutForm items={stock > 0 ? [line] : []} />
      </div>
      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
