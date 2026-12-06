import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../context/CatalogContext'
import { useLang } from '../context/LanguageContext'
import { formatBdt } from '../lib/format'

export default function SearchModal({ open, onClose }) {
  const { products } = useCatalog()
  const { t } = useLang()
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) return undefined
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return products.slice(0, 6)
    return products.filter((product) =>
      `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(needle),
    )
  }, [products, query])

  if (!open) return null

  return (
    <div className="no-print fixed inset-0 z-[60] bg-white">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-5 md:px-8">
        <Search size={18} />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('searchPlaceholder')}
          className="w-full bg-transparent text-lg outline-none placeholder:text-neutral-400"
        />
        <button type="button" aria-label="Close search" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <div className="mx-auto max-w-3xl px-4 pb-16 md:px-8">
        {!results.length && <p className="py-10 text-sm text-neutral-500">No matches for “{query}”.</p>}
        <ul className="divide-y divide-line">
          {results.map((product) => (
            <li key={product.id}>
              <Link
                to={`/product/${product.slug}`}
                onClick={onClose}
                className="flex items-center gap-4 py-4"
              >
                <span className="h-16 w-14 shrink-0 bg-studio">
                  {product.images[0] && <img src={product.images[0]} alt="" className="h-full w-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{product.name}</span>
                  <span className="mt-1 block text-[11px] uppercase tracking-[0.16em] text-neutral-500">
                    {product.category}
                  </span>
                </span>
                <span className="text-sm">{formatBdt(product.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
