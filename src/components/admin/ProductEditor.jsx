import { useEffect, useState } from 'react'
import { slugify } from '../../lib/format'
import { hexColor, saveProduct, setProductImages, uploadImageFiles } from '../../lib/inventory'
import { SIZE_OPTIONS } from '../../lib/productForm'
import ImageDropzone from './ImageDropzone'

const labelClass = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500'
const inputClass = 'w-full border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-ink'

function Section({ title, aside, children }) {
  return (
    <section className="border-t border-line pt-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

// Slide-over drawer with the full create / edit form.
export default function ProductEditor({ initialForm, mode, onClose, onSaved }) {
  const [form, setForm] = useState(initialForm)
  const [uploading, setUploading] = useState(false)
  const [localPreviews, setLocalPreviews] = useState([])
  const [toast, setToast] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(event) {
      if (event.key === 'Escape' && !pending && !uploading) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose, pending, uploading])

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

  function updateVariant(index, partial) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((item, itemIndex) => (itemIndex === index ? { ...item, ...partial } : item)),
    }))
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
      await onSaved(form.id ? `Updated ${title}.` : `Saved ${title}.`)
    } catch (err) {
      setError(err.message || 'Could not save the product.')
      setPending(false)
    }
  }

  const sizes = SIZE_OPTIONS[form.category] || SIZE_OPTIONS.shoes
  const formStock = form.variants.reduce((sum, variant) => sum + (Number(variant.stock_quantity) || 0), 0)
  const title = mode === 'edit' ? 'Edit product' : mode === 'clone' ? 'Clone product' : 'New product'

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="product-editor-title">
      <button type="button" aria-label="Close editor" className="absolute inset-0 bg-ink/40 backdrop-blur-[1px]" onClick={() => !pending && !uploading && onClose()} />
      <form id="product-editor" onSubmit={submit} className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">{title}</p>
            <h2 id="product-editor-title" className="mt-0.5 truncate text-lg font-semibold tracking-tight">
              {form.name || 'Untitled product'}
            </h2>
          </div>
          <button type="button" onClick={onClose} disabled={pending || uploading} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] disabled:opacity-40">
            Close
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {mode === 'clone' && (
            <p className="border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              This is a copy. Change the name so the new product gets its own link, then save.
            </p>
          )}

          <ImageDropzone
            label="Upload Product Image"
            multiple
            uploading={uploading}
            previews={[...localPreviews, ...form.imageUrls.split('\n').map((line) => line.trim()).filter(Boolean)]}
            onPick={uploadPicked}
          />
          <details className="group">
            <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Image URL fallback</summary>
            <textarea
              className={`${inputClass} mt-2 min-h-20`}
              placeholder="Optional image URLs, one per line"
              value={form.imageUrls}
              onChange={(event) => patch({ imageUrls: event.target.value })}
            />
          </details>

          <Section title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className={labelClass}>Name</span>
                <input className={inputClass} value={form.name} onChange={(event) => patch({ name: event.target.value })} />
                {form.name && <span className="mt-1 block text-xs text-neutral-500">/{slugify(form.name)}</span>}
              </label>
              <label className="block">
                <span className={labelClass}>Category</span>
                <select className={inputClass} value={form.category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="shoes">Shoes</option>
                  <option value="watches">Watches</option>
                  <option value="combos">Combos</option>
                </select>
              </label>
              <div className="flex flex-wrap items-end gap-4 pb-2.5 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.is_featured} onChange={(event) => patch({ is_featured: event.target.checked })} />
                  Featured
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.is_best_seller} onChange={(event) => patch({ is_best_seller: event.target.checked })} />
                  Best Seller
                </label>
              </div>
              <label className="block sm:col-span-2">
                <span className={labelClass}>Description</span>
                <textarea className={`${inputClass} min-h-24`} value={form.description} onChange={(event) => patch({ description: event.target.value })} />
              </label>
            </div>
          </Section>

          <Section title="Pricing">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={labelClass}>Regular price (BDT)</span>
                <input type="number" min="0" className={inputClass} value={form.base_price} onChange={(event) => patch({ base_price: event.target.value })} />
              </label>
              <label className="block">
                <span className={labelClass}>Discount price (BDT)</span>
                <input type="number" min="0" className={inputClass} value={form.discount_price} onChange={(event) => patch({ discount_price: event.target.value })} />
              </label>
            </div>
          </Section>

          <Section title="Colors">
            <div className="space-y-2">
              {form.colors.map((color, index) => (
                <div key={index} className="flex gap-2">
                  <input type="color" value={hexColor(color.hex)} onChange={(event) => updateColor(index, 'hex', event.target.value)} className="h-10 w-12 shrink-0 border border-line bg-white" aria-label={`${color.name} swatch`} />
                  <input className={`${inputClass} min-w-0 flex-1`} value={color.name} onChange={(event) => updateColor(index, 'name', event.target.value)} />
                  {form.colors.length > 1 && (
                    <button
                      type="button"
                      className="px-2 text-xs uppercase tracking-wider text-neutral-500 hover:text-red-700"
                      onClick={() => {
                        const removed = form.colors[index].name
                        const colors = form.colors.filter((_, colorIndex) => colorIndex !== index)
                        patch({
                          colors,
                          variants: form.variants.map((variant) => (variant.color === removed ? { ...variant, color: colors[0]?.name || '' } : variant)),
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
              + Add color
            </button>
          </Section>

          <Section title="Size and stock" aside={<span className="text-xs text-neutral-600">Total stock {formStock}</span>}>
            <div className="hidden grid-cols-[1fr_1fr_90px_64px] gap-2 pb-1 text-[11px] uppercase tracking-[0.12em] text-neutral-500 sm:grid">
              <span>Size</span>
              <span>Color</span>
              <span>Stock</span>
              <span />
            </div>
            <div className="space-y-2">
              {form.variants.map((variant, index) => (
                <div key={index} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_90px_64px]">
                  <select className={inputClass} value={variant.size} onChange={(event) => updateVariant(index, { size: event.target.value })}>
                    {!sizes.includes(variant.size) && <option value={variant.size}>{variant.size}</option>}
                    {sizes.map((size) => (
                      <option key={size}>{size}</option>
                    ))}
                  </select>
                  <select className={inputClass} value={variant.color} onChange={(event) => updateVariant(index, { color: event.target.value })}>
                    {!form.colors.some((color) => color.name === variant.color) && <option value={variant.color}>{variant.color}</option>}
                    {form.colors.map((color) => (
                      <option key={color.name}>{color.name}</option>
                    ))}
                  </select>
                  <input type="number" min="0" aria-label="Stock" className={inputClass} value={variant.stock_quantity} onChange={(event) => updateVariant(index, { stock_quantity: event.target.value })} />
                  {form.variants.length > 1 ? (
                    <button type="button" className="text-xs uppercase tracking-wider text-neutral-500 hover:text-red-700" onClick={() => patch({ variants: form.variants.filter((_, itemIndex) => itemIndex !== index) })}>
                      Remove
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="mt-2 text-xs uppercase tracking-wider underline"
              onClick={() => patch({ variants: [...form.variants, { size: sizes[0], color: form.colors[0]?.name || '', stock_quantity: 0 }] })}
            >
              + Add variant
            </button>
          </Section>
        </div>

        <footer className="border-t border-line bg-white px-5 py-4">
          {message && <p className="mb-2 text-sm text-neutral-700">{message}</p>}
          {error && <p className="mb-2 whitespace-pre-line text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={pending || uploading} className="flex-1 bg-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-40">
              {pending ? 'Saving…' : form.id ? 'Update product' : 'Save product'}
            </button>
            <button type="button" onClick={onClose} disabled={pending || uploading} className="border border-line px-5 text-xs font-semibold uppercase tracking-[0.16em] disabled:opacity-40">
              Cancel
            </button>
          </div>
        </footer>

        {toast && (
          <div role="alert" className="absolute bottom-24 left-5 right-5 border border-red-200 bg-white p-4 text-sm text-red-700 shadow-lg">
            <p className="font-semibold">Upload failed</p>
            <p className="mt-1">{toast}</p>
            <button type="button" className="mt-2 text-[11px] uppercase tracking-[0.14em]" onClick={() => setToast('')}>
              Close
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
