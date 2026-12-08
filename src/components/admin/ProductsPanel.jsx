import { useEffect, useState } from 'react'
import { useCatalog } from '../../context/CatalogContext'
import BulkImport from './BulkImport'
import { formatBdt, slugify } from '../../lib/format'
import { deleteProduct, hexColor, loadInventory, saveProduct, setProductImages, setVariantStock, uploadImageFiles } from '../../lib/inventory'
import ImageDropzone from './ImageDropzone'
import { loadStoreSettings, saveStoreSettings } from '../../lib/offers'

const SIZE_OPTIONS = {
  shoes: ['40', '41', '42', '43', '44', '45'],
  combos: ['40', '41', '42', '43', '44', '45', 'Standard', 'Free Size'],
  watches: ['Standard', 'Free Size'],
}

const emptyForm = () => ({
  id: null,
  name: '',
  category: 'shoes',
  base_price: '',
  discount_price: '',
  description: '',
  is_featured: false,
  is_best_seller: false,
  imageUrls: '',
  colors: [{ name: 'Cloud White', hex: '#E7E7E7' }],
  variants: [{ size: '40', color: 'Cloud White', stock_quantity: 5 }],
})

function VariantStock({ variant, low, onSaved }) {
  const [value, setValue] = useState(String(variant.stock_quantity ?? 0))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setValue(String(variant.stock_quantity ?? 0))
  }, [variant.stock_quantity])

  async function save(next) {
    const quantity = Math.max(0, Math.round(Number(next) || 0))
    setValue(String(quantity))
    setPending(true)
    setError('')
    try {
      await setVariantStock(variant.id, quantity)
      await onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-1 text-xs">
        <span className="min-w-0 flex-1 text-neutral-600">
          {variant.size} / {variant.color}
          {Number(variant.stock_quantity) === 0 ? (
            <span className="ml-1 bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-rose-800">Out of stock</span>
          ) : low ? (
            <span className="ml-1 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-950">Low stock</span>
          ) : null}
        </span>
        <button type="button" disabled={pending || Number(value) <= 0} className="border border-line px-2 py-1" onClick={() => save(Number(value) - 1)} aria-label="Decrease stock by 1">
          -1
        </button>
        <input
          type="number"
          min="0"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="w-14 border border-line px-1 py-1 text-center"
          aria-label={`${variant.size} ${variant.color} stock`}
        />
        <button type="button" disabled={pending} className="border border-line px-2 py-1" onClick={() => save(Number(value) + 1)} aria-label="Increase stock by 1">
          +1
        </button>
        <button type="button" disabled={pending || !variant.id} className="px-1 uppercase tracking-wider underline" onClick={() => save(value)}>
          Save
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

function formFromProduct(product) {
  const colors = product.colors.length
    ? product.colors.map((color) => ({ name: color.name, hex: hexColor(color.hex) }))
    : [{ name: 'Cloud White', hex: '#E7E7E7' }]
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    base_price: String(product.compareAt || product.price || ''),
    discount_price: product.compareAt ? String(product.price) : '',
    description: product.description || '',
    is_featured: Boolean(product.featured),
    is_best_seller: Boolean(product.bestSeller),
    imageUrls: (product.images || []).join('\n'),
    colors,
    variants: product.variants.length
      ? product.variants.map((variant) => ({
          size: variant.size,
          color: variant.color,
          stock_quantity: variant.stock_quantity,
        }))
      : [{ size: product.category === 'watches' ? 'Standard' : '40', color: colors[0].name, stock_quantity: 0 }],
  }
}

export default function ProductsPanel() {
  const { source, error: catalogError, refresh } = useCatalog()
  const [inventory, setInventory] = useState([])
  const [inventoryError, setInventoryError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [uploading, setUploading] = useState(false)
  const [localPreviews, setLocalPreviews] = useState([])
  const [toast, setToast] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [settingsRow, setSettingsRow] = useState(null)
  const [threshold, setThreshold] = useState('3')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [lowOnly, setLowOnly] = useState(false)
  const [thresholdMessage, setThresholdMessage] = useState('')

  async function reloadInventory() {
    try {
      setInventory(await loadInventory())
      setInventoryError('')
    } catch (err) {
      setInventory([])
      setInventoryError(err.message)
    }
    await refresh()
  }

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
    return () => {
      active = false
    }
  }, [])

  function patch(partial) {
    setForm((current) => ({ ...current, ...partial }))
  }

  function setCategory(category) {
    setForm((current) => ({
      ...current,
      category,
      variants: current.variants.map((variant) => ({
        ...variant,
        size:
          category === 'watches'
            ? variant.size === 'Free Size' ? 'Free Size' : 'Standard'
            : variant.size === 'Standard' || variant.size === 'Free Size'
              ? '40'
              : variant.size,
      })),
    }))
  }

  function updateColor(index, key, value) {
    setForm((current) => {
      const previous = current.colors[index].name
      const colors = current.colors.map((color, colorIndex) => (colorIndex === index ? { ...color, [key]: value } : color))
      const variants =
        key === 'name'
          ? current.variants.map((variant) => (variant.color === previous ? { ...variant, color: value } : variant))
          : current.variants
      return { ...current, colors, variants }
    })
  }

  function beginEdit(product) {
    setForm(formFromProduct(product))
    setLocalPreviews([])
    setToast('')
    setMessage('')
    setError('')
    document.getElementById('product-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function uploadPicked(picked) {
    const locals = picked.map((file) => URL.createObjectURL(file))
    setLocalPreviews(locals)
    setUploading(true)
    setToast('')
    setError('')
    try {
      const urls = await uploadImageFiles(picked, slugify(form.name || 'product'))
      const existing = form.imageUrls
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      const images = [...urls, ...existing.filter((url) => !urls.includes(url))]
      patch({ imageUrls: images.join('\n') })
      if (form.id) {
        await setProductImages(form.id, images)
        setMessage('Image uploaded and saved on this product.')
      } else {
        setMessage('Image uploaded. Save the product to store this URL on the new record.')
      }
    } catch (err) {
      const text = err.message || 'Could not upload the image to product-images.'
      setToast(text)
      setError(text)
    } finally {
      setLocalPreviews([])
      setUploading(false)
      setTimeout(() => locals.forEach((url) => URL.revokeObjectURL(url)), 0)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    setPending(true)
    try {
      const title = await saveProduct({ form, files: [] })
      setMessage(form.id ? `Updated ${title}.` : `Saved ${title}.`)
      setForm(emptyForm())
      await reloadInventory()
    } catch (err) {
      setError(err.message || 'Could not save the product.')
    } finally {
      setPending(false)
    }
  }

  const sizes = SIZE_OPTIONS[form.category] || SIZE_OPTIONS.shoes
  const limit = Number.isFinite(Number(threshold)) ? Number(threshold) : 3
  const formStock = form.variants.reduce((sum, variant) => sum + (Number(variant.stock_quantity) || 0), 0)

  async function removeProduct(product) {
    setError('')
    setMessage('')
    setPending(true)
    setInventory((current) => current.filter((item) => item.id !== product.id))
    if (form.id === product.id) setForm(emptyForm())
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
  const lowLines = inventory.flatMap((product) =>
    product.variants
      .filter((variant) => Number(variant.stock_quantity) <= limit)
      .map((variant) => ({ product, variant })),
  )
  const visibleInventory = lowOnly
    ? inventory.filter((product) => product.variants.some((variant) => Number(variant.stock_quantity) <= limit))
    : inventory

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

  return (
    <div className="space-y-8">
      <section className="border border-line bg-studio p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">Low-stock alert</h2>
            <p className="mt-2 text-sm text-neutral-700">
              {lowLines.length
                ? `${lowLines.length} size${lowLines.length === 1 ? '' : 's'} at or below ${limit}. ${lowLines.filter((line) => Number(line.variant.stock_quantity) === 0).length} out of stock.`
                : `No sizes are at or below ${limit}.`}
            </p>
          </div>
          <form onSubmit={saveThreshold} className="flex flex-wrap items-end gap-2">
            <label>
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Threshold</span>
              <input type="number" min="0" value={threshold} onChange={(event) => setThreshold(event.target.value)} className="w-24 border border-line bg-white px-2 py-2 text-sm" />
            </label>
            <button type="submit" className="border border-ink bg-white px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
              Save
            </button>
            <button type="button" onClick={() => setLowOnly((current) => !current)} className={`px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] ${lowOnly ? 'bg-ink text-white' : 'border border-line bg-white'}`}>
              {lowOnly ? 'Showing low stock' : 'Filter low stock'}
            </button>
          </form>
        </div>
        {thresholdMessage && <p className="mt-2 text-sm text-neutral-700">{thresholdMessage}</p>}
        {!!lowLines.length && (
          <ul className="mt-3 space-y-1 text-sm">
            {lowLines.map((line) => (
              <li key={`${line.product.id}-${line.variant.id || line.variant.size}-${line.variant.color}`}>
                {line.product.name} · {line.variant.size} / {line.variant.color} · {Number(line.variant.stock_quantity) === 0 ? 'Out of stock' : `${line.variant.stock_quantity} left`}
              </li>
            ))}
          </ul>
        )}
      </section>
      {toast && (
        <div role="alert" className="fixed bottom-4 right-4 z-50 max-w-sm border border-red-200 bg-white p-4 text-sm text-red-700 shadow-lg">
          <p className="font-semibold">Upload failed</p>
          <p className="mt-1">{toast}</p>
          <button type="button" className="mt-2 text-[11px] uppercase tracking-[0.14em]" onClick={() => setToast('')}>
            Close
          </button>
        </div>
      )}
      <BulkImport onDone={reloadInventory} />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <form id="product-editor" onSubmit={submit} className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">{form.id ? 'Edit product' : 'New product'}</h2>
            {form.id && (
              <button type="button" className="text-xs uppercase tracking-[0.14em] text-neutral-500" onClick={() => setForm(emptyForm())}>
                Cancel
              </button>
            )}
          </div>
          <ImageDropzone
            label="Upload Product Image"
            multiple
            uploading={uploading}
            previews={[...localPreviews, ...form.imageUrls.split('\n').map((line) => line.trim()).filter(Boolean)]}
            onPick={uploadPicked}
          />
          <label className="block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Image URL fallback</span>
            <textarea
              className="min-h-20 w-full border border-line px-3 py-3 text-sm outline-none focus:border-ink"
              placeholder="Optional image URLs, one per line"
              value={form.imageUrls}
              onChange={(event) => patch({ imageUrls: event.target.value })}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Name</span>
              <input className="w-full border border-line px-3 py-3 text-sm outline-none focus:border-ink" value={form.name} onChange={(event) => patch({ name: event.target.value })} />
              {form.name && <span className="mt-1 block text-xs text-neutral-500">/{slugify(form.name)}</span>}
            </label>
            <label className="block">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Category</span>
              <select className="w-full border border-line bg-white px-3 py-3 text-sm" value={form.category} onChange={(event) => setCategory(event.target.value)}>
                <option value="shoes">Shoes</option>
                <option value="watches">Watches</option>
                <option value="combos">Combos</option>
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-4 pb-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.is_featured} onChange={(event) => patch({ is_featured: event.target.checked })} />
                Featured
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.is_best_seller} onChange={(event) => patch({ is_best_seller: event.target.checked })} />
                Best Seller
              </label>
            </div>
            <label className="block">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Regular price (BDT)</span>
              <input type="number" min="0" className="w-full border border-line px-3 py-3 text-sm outline-none focus:border-ink" value={form.base_price} onChange={(event) => patch({ base_price: event.target.value })} />
            </label>
            <label className="block">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Discount price (BDT)</span>
              <input type="number" min="0" className="w-full border border-line px-3 py-3 text-sm outline-none focus:border-ink" value={form.discount_price} onChange={(event) => patch({ discount_price: event.target.value })} />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Description</span>
              <textarea className="min-h-24 w-full border border-line px-3 py-3 text-sm outline-none focus:border-ink" value={form.description} onChange={(event) => patch({ description: event.target.value })} />
            </label>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Colors</p>
            <div className="mt-3 space-y-2">
              {form.colors.map((color, index) => (
                <div key={index} className="flex gap-2">
                  <input className="min-w-0 flex-1 border border-line px-3 py-2 text-sm" value={color.name} onChange={(event) => updateColor(index, 'name', event.target.value)} />
                  <input type="color" value={hexColor(color.hex)} onChange={(event) => updateColor(index, 'hex', event.target.value)} className="h-10 w-12 border border-line bg-white" />
                  {form.colors.length > 1 && (
                    <button
                      type="button"
                      className="px-2 text-xs uppercase tracking-wider"
                      onClick={() => {
                        const removed = form.colors[index].name
                        const colors = form.colors.filter((_, colorIndex) => colorIndex !== index)
                        patch({
                          colors,
                          variants: form.variants.map((variant) =>
                            variant.color === removed ? { ...variant, color: colors[0]?.name || '' } : variant,
                          ),
                        })
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" className="mt-2 text-xs uppercase tracking-wider underline" onClick={() => patch({ colors: [...form.colors, { name: 'New color', hex: '#111111' }] })}>
              Add color
            </button>
          </div>

          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Size and stock</p>
              <p className="text-xs text-neutral-600">Total stock {formStock}</p>
            </div>
            <div className="mt-3 hidden grid-cols-[1fr_1fr_90px] gap-2 text-[11px] uppercase tracking-[0.12em] text-neutral-500 sm:grid">
              <span>Size</span>
              <span>Color</span>
              <span>Stock</span>
            </div>
            <div className="mt-2 space-y-2">
              {form.variants.map((variant, index) => (
                <div key={index} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_90px_auto]">
                  <select
                    className="border border-line bg-white px-2 py-2 text-sm"
                    value={variant.size}
                    onChange={(event) =>
                      patch({
                        variants: form.variants.map((item, itemIndex) => (itemIndex === index ? { ...item, size: event.target.value } : item)),
                      })
                    }
                  >
                    {!sizes.includes(variant.size) && <option value={variant.size}>{variant.size}</option>}
                    {sizes.map((size) => (
                      <option key={size}>{size}</option>
                    ))}
                  </select>
                  <select
                    className="border border-line bg-white px-2 py-2 text-sm"
                    value={variant.color}
                    onChange={(event) =>
                      patch({
                        variants: form.variants.map((item, itemIndex) => (itemIndex === index ? { ...item, color: event.target.value } : item)),
                      })
                    }
                  >
                    {!form.colors.some((color) => color.name === variant.color) && <option value={variant.color}>{variant.color}</option>}
                    {form.colors.map((color) => (
                      <option key={color.name}>{color.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    aria-label="Stock"
                    className="border border-line px-2 py-2 text-sm"
                    value={variant.stock_quantity}
                    onChange={(event) =>
                      patch({
                        variants: form.variants.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, stock_quantity: event.target.value } : item,
                        ),
                      })
                    }
                  />
                  {form.variants.length > 1 && (
                    <button
                      type="button"
                      className="text-xs uppercase tracking-wider"
                      onClick={() => patch({ variants: form.variants.filter((_, itemIndex) => itemIndex !== index) })}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="mt-2 text-xs uppercase tracking-wider underline"
              onClick={() =>
                patch({
                  variants: [...form.variants, { size: sizes[0], color: form.colors[0]?.name || '', stock_quantity: 0 }],
                })
              }
            >
              Add variant
            </button>
          </div>

          {message && <p className="text-sm text-neutral-700">{message}</p>}
          {error && <p className="whitespace-pre-line text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={pending} className="bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-40">
            {pending ? 'Saving…' : form.id ? 'Update product' : 'Save product'}
          </button>
        </form>

        <aside>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Inventory</p>
          {inventoryError && <p className="mt-2 text-xs leading-5 text-red-600">{inventoryError}</p>}
          {!inventory.length && !inventoryError && (
            <p className="mt-2 text-xs leading-5 text-neutral-500">
              No products are stored yet.
              {source === 'fallback' ? ' The storefront is still showing the studio preview.' : ''}
              {catalogError ? ` ${catalogError}` : ''}
            </p>
          )}
          <ul className="mt-4 space-y-4">
            {visibleInventory.map((product) => {
              const stock = product.variants.reduce((sum, variant) => sum + Number(variant.stock_quantity || 0), 0)
              return (
                <li key={product.id} className={`border p-3 ${stock === 0 ? 'border-rose-200 bg-rose-50/40' : product.variants.some((variant) => Number(variant.stock_quantity) <= limit) ? 'border-amber-200' : 'border-line'}`}>
                  <div className="flex gap-3">
                    <span className="h-14 w-12 shrink-0 bg-studio">
                      {product.images[0] && <img src={product.images[0]} alt="" className="h-full w-full object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{product.name}</span>
                      <span className="block text-xs text-neutral-500">
                        {product.category} · {formatBdt(product.compareAt || product.price)}
                        {product.compareAt ? ` / ${formatBdt(product.price)}` : ''} · {stock === 0 ? 'Out of stock' : `${stock} in stock`}
                      </span>
                      <span className="mt-1 flex gap-3">
                        <button type="button" className="text-[11px] uppercase tracking-[0.14em] underline" onClick={() => beginEdit(product)}>
                          Edit
                        </button>
                        <button type="button" className="text-[11px] uppercase tracking-[0.14em] text-red-700 underline" onClick={() => setConfirmDelete(product.id)}>
                          Delete
                        </button>
                      </span>
                      {confirmDelete === product.id && (
                        <span className="mt-2 block border border-line bg-white p-2 text-xs">
                          Remove {product.name}? This cannot be undone.
                          <span className="mt-2 flex gap-2">
                            <button type="button" disabled={pending} className="bg-red-700 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-40" onClick={() => removeProduct(product)}>
                              Delete
                            </button>
                            <button type="button" className="border border-line px-2 py-1 text-[11px] uppercase tracking-[0.12em]" onClick={() => setConfirmDelete(null)}>
                              Cancel
                            </button>
                          </span>
                        </span>
                      )}
                    </span>
                  </div>
                  {product.variants.map((variant) => (
                    <VariantStock
                      key={variant.id || `${variant.size}-${variant.color}`}
                      variant={variant}
                      low={Number(variant.stock_quantity) <= limit}
                      onSaved={reloadInventory}
                    />
                  ))}
                </li>
              )
            })}
          </ul>
        </aside>
      </div>
    </div>
  )
}
