import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useLang } from '../context/LanguageContext'
import { imagesFor, sizesFor, stockFor } from '../lib/catalog'
import { discountPercent, formatBdt } from '../lib/format'

export default function ProductCard({ product }) {
  const { addItem, openCart } = useCart()
  const { t } = useLang()
  const [color, setColor] = useState(product.colors[0]?.name || '')
  const [picking, setPicking] = useState(false)
  const photos = imagesFor(product, color)
  const primary = photos[0]
  const percent = discountPercent(product)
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
    <article className="group">
      <div className="relative bg-studio">
        <Link to={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden">
          {primary && <img src={primary} alt={product.name} className="absolute inset-0 h-full w-full object-cover" />}
        </Link>
        {percent > 0 && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-white">
            {percent}% OFF
          </span>
        )}
        {picking && (
          <div className="absolute inset-x-1.5 bottom-1.5 flex flex-wrap gap-1 bg-white p-1.5 shadow-sm">
            {sizes.map((size) => {
              const stock = stockFor(product, size, color)
              return (
                <button
                  key={size}
                  type="button"
                  disabled={stock === 0}
                  onClick={() => add(size)}
                  className="min-w-8 border border-line px-1.5 py-1 text-[11px] disabled:line-through disabled:opacity-40"
                >
                  {size}
                </button>
              )
            })}
          </div>
        )}
      </div>
      <div className="mt-2">
        <Link to={`/product/${product.slug}`} className="line-clamp-2 text-xs font-medium leading-4 md:text-sm">
          {product.name}
        </Link>
        <p className="mt-0.5 truncate text-[11px] text-neutral-500">
          {t(product.category)}
          {color ? ` · ${color}` : ''}
        </p>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-sm font-semibold">{formatBdt(product.price)}</span>
          {product.compareAt > product.price && (
            <span className="text-[11px] text-neutral-400 line-through">{formatBdt(product.compareAt)}</span>
          )}
        </div>
        {product.colors.length > 1 && (
          <div className="mt-1.5 flex gap-1.5">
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
                className={`h-3 w-3 rounded-full ${color === swatch.name ? 'ring-2 ring-ink ring-offset-1' : 'ring-1 ring-black/15'}`}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>
        )}
        <button
          type="button"
          disabled={!available}
          onClick={() => {
            if (sizes.length <= 1) add(sizes[0])
            else setPicking((open) => !open)
          }}
          className="mt-2 w-full border border-ink py-1.5 text-[11px] font-semibold uppercase tracking-wide transition group-hover:bg-ink group-hover:text-white disabled:opacity-40"
        >
          {t('quickAdd')}
        </button>
      </div>
    </article>
  )
}
