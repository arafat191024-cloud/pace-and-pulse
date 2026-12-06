import { ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { imagesFor, sizesFor, stockFor } from '../lib/catalog'
import { useLang } from '../context/LanguageContext'
import { formatBdt, savingsAmount } from '../lib/format'

export default function ProductCard({ product }) {
  const { addItem, openCart } = useCart()
  const { t } = useLang()
  const [color, setColor] = useState(product.colors[0]?.name || '')
  const [picking, setPicking] = useState(false)
  const photos = imagesFor(product, color)
  const primary = photos[0]
  const secondary = photos[1] || photos[0]
  const saved = savingsAmount(product)
  const sizes = sizesFor(product, color)
  const available = sizes.some((size) => stockFor(product, size, color) > 0)

  function add(size) {
    const stock = stockFor(product, size, color)
    if (stock <= 0) return
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: imagesFor(product, color)[0],
      size,
      color,
      unitPrice: product.price,
      quantity: 1,
      maxStock: stock,
    })
    setPicking(false)
    openCart()
  }

  return (
    <article>
      <div className="group relative bg-studio">
        <Link to={`/product/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden">
          {primary && (
            <img
              src={primary}
              alt={product.name}
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:opacity-0"
            />
          )}
          {secondary && (
            <img
              src={secondary}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100"
            />
          )}
        </Link>
        {saved > 0 && (
          <span className="absolute left-2 top-2 bg-ink px-2 py-1 text-[10px] font-semibold tracking-wide text-white md:left-3 md:top-3">
            {t('save', { amount: formatBdt(saved) })}
          </span>
        )}
        {product.badge && (
          <span className="absolute right-2 top-2 bg-white px-2 py-1 text-[10px] font-semibold tracking-wider text-gold md:right-3 md:top-3">
            {product.badge === 'Best Seller' ? t('bestSeller') : product.badge === 'Featured' ? t('featured') : product.badge}
          </span>
        )}
        <button
          type="button"
          aria-label={`Add ${product.name}`}
          disabled={!available}
          onClick={() => {
            if (sizes.length <= 1) add(sizes[0])
            else setPicking((open) => !open)
          }}
          className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center bg-white text-ink shadow-sm disabled:opacity-40"
        >
          <ShoppingBag size={16} />
        </button>
        {picking && (
          <div className="absolute inset-x-2 bottom-14 flex flex-wrap gap-1 bg-white p-2 shadow-sm md:inset-x-3">
            {sizes.map((size) => {
              const stock = stockFor(product, size, color)
              return (
                <button
                  key={size}
                  type="button"
                  disabled={stock === 0}
                  onClick={() => add(size)}
                  className="min-w-9 border border-line px-2 py-1 text-xs disabled:line-through disabled:opacity-40"
                >
                  {size}
                </button>
              )
            })}
          </div>
        )}
      </div>
      <div className="mt-3">
        <Link to={`/product/${product.slug}`} className="text-sm font-medium tracking-tight">
          {product.name}
        </Link>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <span>{formatBdt(product.price)}</span>
          {product.compareAt > product.price && (
            <span className="text-xs text-neutral-400 line-through">{formatBdt(product.compareAt)}</span>
          )}
        </div>
        <div className="mt-2 flex gap-2">
          {product.colors.map((swatch) => (
            <button
              key={swatch.name}
              type="button"
              aria-label={swatch.name}
              title={swatch.name}
              onClick={() => {
                setColor(swatch.name)
                setPicking(false)
              }}
              className={`h-3.5 w-3.5 rounded-full ${
                color === swatch.name ? 'ring-2 ring-ink ring-offset-2' : 'ring-1 ring-black/15'
              }`}
              style={{ backgroundColor: swatch.hex }}
            />
          ))}
        </div>
      </div>
    </article>
  )
}
