import ProductCard from './ProductCard'

const gridClass = 'grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6'

export default function ProductGrid({ products, loading, bestIds }) {
  if (loading) {
    return (
      <div className={gridClass}>
        {Array.from({ length: 12 }, (_, index) => (
          <div key={index} className="aspect-square animate-pulse bg-studio" />
        ))}
      </div>
    )
  }

  if (!products.length) {
    return <p className="py-16 text-center text-sm text-neutral-500">No products in this edit yet.</p>
  }

  return (
    <div className={gridClass}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} best={bestIds ? bestIds.has(product.id) : product.bestSeller} />
      ))}
    </div>
  )
}
