import { useEffect, useMemo, useState } from 'react'
import CategoryShowcase from '../components/CategoryShowcase'
import OfferCarousel from '../components/OfferCarousel'
import ProductGrid from '../components/ProductGrid'
import TrustStrip from '../components/TrustStrip'
import { useCatalog } from '../context/CatalogContext'
import { useLang } from '../context/LanguageContext'
import { loadBestSellerCounts } from '../lib/catalog'
import { usePageTitle } from '../lib/usePageTitle'

const CATEGORIES = ['all', 'shoes', 'watches', 'combos']
const TABS = [
  ['new', 'newArrivals', 'justLanded'],
  ['best', 'bestSellers', 'mostLoved'],
  ['all', 'allProducts', 'fullCatalog'],
]

function newestFirst(a, b) {
  const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0
  const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0
  return tb - ta
}

export default function Home() {
  const { products, loading } = useCatalog()
  const { t } = useLang()
  const [tab, setTab] = useState('new')
  const [category, setCategory] = useState('all')
  const [counts, setCounts] = useState(null)
  usePageTitle('')

  useEffect(() => {
    let active = true
    loadBestSellerCounts(30).then((result) => {
      if (active) setCounts(result)
    })
    return () => {
      active = false
    }
  }, [])

  // Real sales first (last 30 days), then products the admin ticked as Best Seller.
  const bestSellers = useMemo(() => {
    const sold = counts
      ? products.filter((product) => (counts[product.id] || 0) > 0).sort((a, b) => counts[b.id] - counts[a.id])
      : []
    const picked = products.filter((product) => product.bestSeller && !sold.includes(product))
    return [...sold, ...picked].slice(0, 12)
  }, [products, counts])

  const bestIds = useMemo(() => new Set(bestSellers.map((product) => product.id)), [bestSellers])
  const hasBest = bestSellers.length > 0
  const activeTab = tab === 'best' && !hasBest && !loading ? 'new' : tab

  const visible = useMemo(() => {
    const base = activeTab === 'best' ? bestSellers : activeTab === 'new' ? [...products].sort(newestFirst) : products
    return category === 'all' ? base : base.filter((product) => product.category === category)
  }, [activeTab, bestSellers, products, category])

  const tabs = TABS.filter(([id]) => id !== 'best' || hasBest)
  const current = TABS.find(([id]) => id === activeTab)

  return (
    <>
      <OfferCarousel />
      <CategoryShowcase />
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">{t(current[2])}</p>
            <div role="tablist" aria-label={t('trending')} className="mt-1 flex gap-4 overflow-x-auto md:gap-5">
              {tabs.map(([id, label]) => {
                const selected = activeTab === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setTab(id)}
                    className={`shrink-0 border-b-2 pb-1 text-lg font-semibold uppercase tracking-tight md:text-2xl ${
                      selected ? 'border-ink text-ink' : 'border-transparent text-neutral-400 hover:text-neutral-700'
                    }`}
                  >
                    {t(label)}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {CATEGORIES.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={category === id}
                onClick={() => setCategory(id)}
                className={`shrink-0 border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] ${
                  category === id ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink'
                }`}
              >
                {t(id)}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6" role="tabpanel">
          <ProductGrid products={visible} loading={loading} bestIds={bestIds} />
        </div>
      </section>
      <TrustStrip />
    </>
  )
}
