import { useState } from 'react'
import CategoryShowcase from '../components/CategoryShowcase'
import OfferCarousel from '../components/OfferCarousel'
import ProductGrid from '../components/ProductGrid'
import TrustStrip from '../components/TrustStrip'
import { useCatalog } from '../context/CatalogContext'
import { useLang } from '../context/LanguageContext'
import { usePageTitle } from '../lib/usePageTitle'

const FILTERS = ['all', 'shoes', 'watches', 'combos']

export default function Home() {
  const { products, loading } = useCatalog()
  const { t } = useLang()
  const [filter, setFilter] = useState('all')
  usePageTitle('')

  const visible = filter === 'all' ? products : products.filter((product) => product.category === filter)

  return (
    <>
      <OfferCarousel />
      <CategoryShowcase />
      <section className="mx-auto max-w-[1440px] px-4 pb-14 md:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">{t('thisWeek')}</p>
            <h2 className="mt-2 text-3xl font-semibold uppercase tracking-tight">{t('trending')}</h2>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {FILTERS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`shrink-0 border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] ${
                  filter === id ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink'
                }`}
              >
                {t(id)}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6">
          <ProductGrid products={visible} loading={loading} />
        </div>
      </section>
      <TrustStrip />
    </>
  )
}
