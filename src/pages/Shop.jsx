import { useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import ProductGrid from '../components/ProductGrid'
import { useCatalog } from '../context/CatalogContext'
import { useLang } from '../context/LanguageContext'
import { usePageTitle } from '../lib/usePageTitle'

const TITLES = {
  all: 'All',
  shoes: 'Shoes',
  watches: 'Watches',
  combos: 'Combos',
}

export default function Shop() {
  const { category = 'all' } = useParams()
  const [params] = useSearchParams()
  const style = params.get('style')
  const { products, loading } = useCatalog()
  const { t } = useLang()
  const safeCategory = TITLES[category] ? category : 'all'
  const titleKey = style === 'sneakers' ? 'sneakers' : style === 'formal' ? 'formals' : safeCategory
  const title = t(titleKey)
  usePageTitle(title)

  const visible = useMemo(() => {
    return products.filter((product) => {
      const categoryMatch = safeCategory === 'all' || product.category === safeCategory
      const styleMatch = !style || product.style === style
      return categoryMatch && styleMatch
    })
  }, [products, safeCategory, style])

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 md:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">{t('catalog')}</p>
      <h1 className="mt-2 text-4xl font-semibold uppercase tracking-tight">{title}</h1>
      <p className="mt-3 text-sm text-neutral-600">{loading ? t('loadingEdit') : t('pieces', { count: visible.length })}</p>
      <div className="mt-8">
        <ProductGrid products={visible} loading={loading} />
      </div>
    </section>
  )
}
