import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCatalog } from '../../context/CatalogContext'
import { formatBdt } from '../../lib/format'
import { deleteProduct, loadInventory } from '../../lib/inventory'
import { loadStoreSettings, saveStoreSettings } from '../../lib/offers'
import BulkImport from './BulkImport'
import { cloneForm, emptyForm, formFromProduct } from '../../lib/productForm'
import ProductEditor from './ProductEditor'
import VariantStock from './VariantStock'

const FILTERS = [
  ['all', 'All'],
  ['shoes', 'Shoes'],
  ['watches', 'Watches'],
  ['combos', 'Combos'],
  ['low', 'Low Stock'],
  ['out', 'Out of Stock'],
]

const CATEGORY_STYLE = {
  shoes: 'bg-sky-50 text-sky-800 border-sky-200',
  watches: 'bg-violet-50 text-violet-800 border-violet-200',
  combos: 'bg-emerald-50 text-emerald-800 border-emerald-200',
}

const VARIANT_PREVIEW = 4

function totalStock(product) {
  return product.variants.reduce((sum, variant) => sum + Number(variant.stock_quantity || 0), 0)
}

function stockStatus(product, limit) {
  if (totalStock(product) === 0) return 'out'
  if (product.variants.some((variant) => Number(variant.stock_quantity) <= limit)) return 'low'
  return 'in'
}

function StatusBadge({ status }) {
  const styles = {
    in: ['In Stock', 'border-emerald-200 bg-emerald-50 text-emerald-800'],
    low: ['Low Stock', 'border-amber-200 bg-amber-50 text-amber-900'],
    out: ['Out of Stock', 'border-rose-200 bg-rose-50 text-rose-800'],
  }
  const [label, className] = styles[status]
  return <span className={`inline-block whitespace-nowrap border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${className}`}>{label}</span>
}

function CategoryBadge({ category }) {
  return (
    <span className={`inline-block border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${CATEGORY_STYLE[category] || 'border-line bg-studio text-neutral-700'}`}>
      {category}
    </span>
  )
}

function ToolbarButton({ active, onClick, children, badge }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={active}
      className={`inline-flex items-center gap-2 border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] ${active ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
    >
      {children}
      {badge ? <span className={`px-1.5 text-[10px] ${active ? 'bg-white text-ink' : 'bg-amber-100 text-amber-950'}`}>{badge}</span> : null}
    </button>
  )
}

function ProductSummary({ product }) {
  const sizes = [...new Set(product.variants.map((variant) => variant.size))]
  return (
    <div className="flex min-w-0 gap-3">
      <span className="h-16 w-14 shrink-0 overflow-hidden border border-line bg-studio">
        {product.images[0] && <img src={product.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </span>
      <span className="min-w-0">
        <span className="block font-medium leading-5 text-ink">{product.name}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          <CategoryBadge category={product.category} />
          {product.featured && <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-gold">Featured</span>}
          {product.bestSeller && <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-gold">Best Seller</span>}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1 text-xs text-neutral-500">
          {product.colors.map((color) => (
            <span key={color.name} title={color.name} className="h-3 w-3 rounded-full border border-black/10" style={{ background: color.hex }} />
          ))}
          <span className="ml-1">{sizes.length ? sizes.join(', ') : 'No sizes'}</span>
        </span>
      </span>
    </div>
  )
}

function Pricing({ product }) {
  const percent = product.compareAt > product.price ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100) : 0
  return (
    <div className="whitespace-nowrap">
      <p className="font-semibold tabular-nums">{formatBdt(product.price)}</p>
      {product.compareAt > product.price && (
        <p className="text-xs text-neutral-500">
          <span className="tabular-nums line-through">{formatBdt(product.compareAt)}</span>
          <span className="ml-1.5 font-semibold text-emerald-700">−{percent}%</span>
        </p>
      )}
    </div>
  )
}

function StockCell({ product, limit, onSaved }) {
  const [expanded, setExpanded] = useState(false)
  const status = stockStatus(product, limit)
  const total = totalStock(product)
  const variants = expanded ? product.variants : product.variants.slice(0, VARIANT_PREVIEW)
  const hidden = product.variants.length - variants.length
  return (
    <div className="min-w-[280px]">
      <div className="mb-2 flex items-center gap-2">
        <StatusBadge status={status} />
        <span className="text-xs text-neutral-500 tabular-nums">{total} total</span>
      </div>
      <div className="space-y-1.5">
        {variants.map((variant) => (
          <VariantStock key={variant.id || `${variant.size}-${variant.color}`} variant={variant} low={Number(variant.stock_quantity) <= limit} onSaved={onSaved} />
        ))}
        {!product.variants.length && <p className="text-xs text-neutral-500">No sizes yet. Edit the product to add stock.</p>}
      </div>
      {(hidden > 0 || expanded) && product.variants.length > VARIANT_PREVIEW && (
        <button type="button" onClick={() => setExpanded((current) => !current)} className="mt-1.5 text-[11px] uppercase tracking-[0.12em] text-neutral-500 underline">
          {expanded ? 'Show less' : `Show ${hidden} more`}
        </button>
      )}
    </div>
  )
}

function RowActions({ product, pending, confirming, onEdit, onClone, onAskDelete, onCancelDelete, onDelete }) {
  if (confirming) {
    return (
      <div className="w-44 border border-red-200 bg-red-50 p-2 text-xs text-red-900">
        Delete {product.name}? This cannot be undone.
        <div className="mt-2 flex gap-1.5">
          <button type="button" disabled={pending} className="bg-red-700 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-40" onClick={onDelete}>
            Delete
          </button>
          <button type="button" className="border border-line bg-white px-2 py-1 text-[11px] uppercase tracking-[0.12em]" onClick={onCancelDelete}>
            Cancel
          </button>
        </div>
      </div>
    )
  }
  const base = 'border px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]'
  return (
    <div className="flex flex-wrap gap-1.5 lg:flex-col lg:items-stretch">
      <button type="button" className={`${base} border-ink bg-ink text-white`} onClick={onEdit}>
        Edit
      </button>
      <button type="button" className={`${base} border-line bg-white hover:border-ink`} onClick={onClone}>
        Clone
      </button>
      <button type="button" className={`${base} border-line bg-white text-red-700 hover:border-red-700`} onClick={onAskDelete}>
        Delete
      </button>
    </div>
  )
}

export default function ProductsPanel() {
  const { source, error: catalogError, refresh } = useCatalog()
  const [inventory, setInventory] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [inventoryError, setInventoryError] = useState('')
  const [editor, setEditor] = useState(null) // { key, mode, form }
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [settingsRow, setSettingsRow] = useState(null)
  const [threshold, setThreshold] = useState('3')
  const [thresholdMessage, setThresholdMessage] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [panel, setPanel] = useState(null) // 'alerts' | 'import' | null

  const reloadInventory = useCallback(async () => {
    try {
      setInventory(await loadInventory())
      setInventoryError('')
    } catch (err) {
      setInventory([])
      setInventoryError(err.message)
    }
    await refresh()
  }, [refresh])

  useEffect(() => {
    let active = true
    loadStoreSettings()
      .then((row) => {
        if (!active || !row) return
        setSettingsRow(row)
        if (row.low_stock_threshold != null) setThreshold(String(row.low_stock_threshold))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    loadInventory()
      .then((rows) => {
        if (active) setInventory(rows)
      })
      .catch((err) => {
        if (active) setInventoryError(err.message)
      })
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  const limit = Number.isFinite(Number(threshold)) ? Number(threshold) : 3

  const counts = useMemo(() => {
    const result = { all: inventory.length, shoes: 0, watches: 0, combos: 0, low: 0, out: 0 }
    for (const product of inventory) {
      if (result[product.category] != null) result[product.category] += 1
      const status = stockStatus(product, limit)
      if (status === 'low') result.low += 1
      if (status === 'out') result.out += 1
    }
    return result
  }, [inventory, limit])

  const lowLines = useMemo(
    () =>
      inventory.flatMap((product) =>
        product.variants.filter((variant) => Number(variant.stock_quantity) <= limit).map((variant) => ({ product, variant })),
      ),
    [inventory, limit],
  )

  const visibleInventory = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return inventory.filter((product) => {
      if (filter === 'low' && stockStatus(product, limit) !== 'low') return false
      if (filter === 'out' && stockStatus(product, limit) !== 'out') return false
      if (['shoes', 'watches', 'combos'].includes(filter) && product.category !== filter) return false
      if (!needle) return true
      const haystack = [
        product.name,
        product.slug,
        product.category,
        ...product.colors.map((color) => color.name),
        ...product.variants.map((variant) => variant.color),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [inventory, filter, query, limit])

  function openEditor(mode, form) {
    setMessage('')
    setError('')
    setConfirmDelete(null)
    setEditor({ key: Date.now(), mode, form })
  }

  const closeEditor = useCallback(() => {
    setEditor(null)
    // An image uploaded to an existing product is saved immediately, so refresh quietly.
    reloadInventory()
  }, [reloadInventory])

  const handleSaved = useCallback(
    async (text) => {
      setEditor(null)
      setMessage(text)
      await reloadInventory()
    },
    [reloadInventory],
  )

  async function removeProduct(product) {
    setError('')
    setMessage('')
    setPending(true)
    setInventory((current) => current.filter((item) => item.id !== product.id))
    if (editor?.form.id === product.id) setEditor(null)
    try {
      await deleteProduct(product.id)
      setMessage(`Removed ${product.name}.`)
      setConfirmDelete(null)
      await refresh()
    } catch (err) {
      setError(err.message || 'Could not delete the product.')
      await reloadInventory()
    } finally {
      setPending(false)
    }
  }

  async function saveThreshold(event) {
    event.preventDefault()
    setThresholdMessage('')
    try {
      const saved = await saveStoreSettings({
        id: settingsRow?.id,
        threshold_enabled: settingsRow?.threshold_enabled ?? true,
        threshold_title: settingsRow?.threshold_title || 'Free Delivery',
        threshold_amount: settingsRow?.threshold_amount ?? 3500,
        low_stock_threshold: threshold,
      })
      setSettingsRow(saved)
      setThresholdMessage('Low-stock threshold saved.')
    } catch (err) {
      setThresholdMessage(err.message)
    }
  }

  const outLines = lowLines.filter((line) => Number(line.variant.stock_quantity) === 0).length

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Products &amp; Inventory</h2>
          <p className="mt-0.5 text-sm text-neutral-500">
            {counts.all} product{counts.all === 1 ? '' : 's'}
            {counts.low ? ` · ${counts.low} low` : ''}
            {counts.out ? ` · ${counts.out} out of stock` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToolbarButton active={panel === 'alerts'} onClick={() => setPanel((current) => (current === 'alerts' ? null : 'alerts'))} badge={lowLines.length || null}>
            Stock alerts
          </ToolbarButton>
          <ToolbarButton active={panel === 'import'} onClick={() => setPanel((current) => (current === 'import' ? null : 'import'))}>
            Bulk import
          </ToolbarButton>
          <button type="button" onClick={() => openEditor('new', emptyForm())} className="bg-gold px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:brightness-95">
            + Add New Product
          </button>
        </div>
      </div>

      {/* Compact utility panels */}
      {panel === 'alerts' && (
        <section className="border border-line bg-studio p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em]">Low-stock alert</h3>
              <p className="mt-1.5 text-sm text-neutral-700">
                {lowLines.length
                  ? `${lowLines.length} size${lowLines.length === 1 ? '' : 's'} at or below ${limit}. ${outLines} out of stock.`
                  : `No sizes are at or below ${limit}.`}
              </p>
            </div>
            <form onSubmit={saveThreshold} className="flex items-end gap-2">
              <label>
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Threshold</span>
                <input type="number" min="0" value={threshold} onChange={(event) => setThreshold(event.target.value)} className="w-24 border border-line bg-white px-2 py-2 text-sm" />
              </label>
              <button type="submit" className="border border-ink bg-white px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                Save
              </button>
            </form>
          </div>
          {thresholdMessage && <p className="mt-2 text-sm text-neutral-700">{thresholdMessage}</p>}
          {!!lowLines.length && (
            <ul className="mt-3 grid max-h-48 gap-x-6 gap-y-1 overflow-y-auto text-sm sm:grid-cols-2">
              {lowLines.map((line) => (
                <li key={`${line.product.id}-${line.variant.id || line.variant.size}-${line.variant.color}`} className="flex justify-between gap-2 border-b border-line/60 py-1">
                  <span className="truncate">
                    {line.product.name} · {line.variant.size} / {line.variant.color}
                  </span>
                  <span className={`shrink-0 font-medium ${Number(line.variant.stock_quantity) === 0 ? 'text-rose-700' : 'text-amber-800'}`}>
                    {Number(line.variant.stock_quantity) === 0 ? 'Out' : `${line.variant.stock_quantity} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {panel === 'import' && <BulkImport onDone={reloadInventory} />}

      {/* Search + filters */}
      <div className="flex flex-col gap-3 border-y border-line py-3 lg:flex-row lg:items-center">
        <label className="relative lg:w-80">
          <span className="sr-only">Search products</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, slug, category, color…"
            className="w-full border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-ink"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map(([value, label]) => {
            const active = filter === value
            const alert = (value === 'low' || value === 'out') && counts[value] > 0
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                  active ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                }`}
              >
                {label}
                <span className={`tabular-nums ${active ? 'text-white/70' : alert ? (value === 'out' ? 'text-rose-700' : 'text-amber-700') : 'text-neutral-400'}`}>{counts[value]}</span>
              </button>
            )
          })}
        </div>
      </div>

      {message && <p className="border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</p>}
      {error && <p className="whitespace-pre-line border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {inventoryError && <p className="text-sm leading-5 text-red-600">{inventoryError}</p>}

      {!loaded && !inventoryError && <p className="py-10 text-center text-sm text-neutral-500">Loading inventory…</p>}

      {loaded && !inventory.length && !inventoryError && (
        <div className="border border-dashed border-line px-4 py-12 text-center">
          <p className="text-sm text-neutral-600">
            No products are stored yet.
            {source === 'fallback' ? ' The storefront is still showing the studio preview.' : ''}
            {catalogError ? ` ${catalogError}` : ''}
          </p>
          <button type="button" onClick={() => openEditor('new', emptyForm())} className="mt-4 bg-ink px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white">
            + Add your first product
          </button>
        </div>
      )}

      {loaded && !!inventory.length && !visibleInventory.length && (
        <div className="py-10 text-center text-sm text-neutral-500">
          No products match.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setQuery('')
              setFilter('all')
            }}
          >
            Clear search &amp; filters
          </button>
        </div>
      )}

      {/* Desktop table */}
      {!!visibleInventory.length && (
        <div className="hidden overflow-x-auto border border-line lg:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-studio text-[11px] uppercase tracking-[0.14em] text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Pricing</th>
                <th className="px-4 py-3 font-semibold">Stock &amp; Inventory</th>
                <th className="w-28 px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visibleInventory.map((product) => {
                const status = stockStatus(product, limit)
                return (
                  <tr key={product.id} className={`align-top ${status === 'out' ? 'bg-rose-50/40' : ''}`}>
                    <td className="max-w-sm px-4 py-4">
                      <ProductSummary product={product} />
                    </td>
                    <td className="px-4 py-4">
                      <Pricing product={product} />
                    </td>
                    <td className="px-4 py-4">
                      <StockCell product={product} limit={limit} onSaved={reloadInventory} />
                    </td>
                    <td className="px-4 py-4">
                      <RowActions
                        product={product}
                        pending={pending}
                        confirming={confirmDelete === product.id}
                        onEdit={() => openEditor('edit', formFromProduct(product))}
                        onClone={() => openEditor('clone', cloneForm(product))}
                        onAskDelete={() => setConfirmDelete(product.id)}
                        onCancelDelete={() => setConfirmDelete(null)}
                        onDelete={() => removeProduct(product)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile / tablet cards */}
      {!!visibleInventory.length && (
        <ul className="space-y-3 lg:hidden">
          {visibleInventory.map((product) => {
            const status = stockStatus(product, limit)
            return (
              <li key={product.id} className={`border p-3 ${status === 'out' ? 'border-rose-200 bg-rose-50/40' : status === 'low' ? 'border-amber-200' : 'border-line'}`}>
                <div className="flex items-start justify-between gap-3">
                  <ProductSummary product={product} />
                  <Pricing product={product} />
                </div>
                <div className="mt-3 overflow-x-auto border-t border-line pt-3">
                  <StockCell product={product} limit={limit} onSaved={reloadInventory} />
                </div>
                <div className="mt-3 border-t border-line pt-3">
                  <RowActions
                    product={product}
                    pending={pending}
                    confirming={confirmDelete === product.id}
                    onEdit={() => openEditor('edit', formFromProduct(product))}
                    onClone={() => openEditor('clone', cloneForm(product))}
                    onAskDelete={() => setConfirmDelete(product.id)}
                    onCancelDelete={() => setConfirmDelete(null)}
                    onDelete={() => removeProduct(product)}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {editor && <ProductEditor key={editor.key} mode={editor.mode} initialForm={editor.form} onClose={closeEditor} onSaved={handleSaved} />}
    </div>
  )
}
