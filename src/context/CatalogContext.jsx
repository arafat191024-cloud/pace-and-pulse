import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { loadCatalog } from '../lib/catalog'

const CatalogContext = createContext(null)

export function CatalogProvider({ children }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('fallback')
  const [error, setError] = useState('')

  async function refresh() {
    const result = await loadCatalog()
    setProducts(result.products)
    setSource(result.source)
    setError(result.error || '')
    setLoading(false)
    return result
  }

  useEffect(() => {
    let active = true
    loadCatalog().then((result) => {
      if (!active) return
      setProducts(result.products)
      setSource(result.source)
      setError(result.error || '')
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const value = useMemo(
    () => ({ products, loading, source, error, refresh }),
    [products, loading, source, error],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  const context = useContext(CatalogContext)
  if (!context) throw new Error('useCatalog must be used inside CatalogProvider')
  return context
}
