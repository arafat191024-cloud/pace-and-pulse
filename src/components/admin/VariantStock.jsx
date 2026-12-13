import { useEffect, useState } from 'react'
import { setVariantStock } from '../../lib/inventory'

// One size/color line with inline -1 / quantity / +1 / Save controls.
export default function VariantStock({ variant, low, onSaved }) {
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

  const stock = Number(variant.stock_quantity) || 0
  const dirty = String(Math.max(0, Math.round(Number(value) || 0))) !== String(stock)
  const tone = stock === 0 ? 'bg-rose-500' : low ? 'bg-amber-500' : 'bg-emerald-500'

  return (
    <div className={pending ? 'opacity-60' : ''}>
      <div className="flex items-center gap-1.5 text-xs">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone}`} aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-neutral-700" title={`${variant.size} / ${variant.color}`}>
          <span className="font-medium text-ink">{variant.size}</span>
          <span className="text-neutral-400"> · </span>
          {variant.color}
        </span>
        <div className="flex shrink-0 items-stretch border border-line bg-white">
          <button
            type="button"
            disabled={pending || Number(value) <= 0}
            className="px-2 py-1 text-neutral-600 hover:bg-studio disabled:opacity-30"
            onClick={() => save(Number(value) - 1)}
            aria-label={`Decrease ${variant.size} ${variant.color} stock by 1`}
          >
            −1
          </button>
          <input
            type="number"
            min="0"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                save(value)
              }
            }}
            className="w-12 border-x border-line px-1 py-1 text-center tabular-nums outline-none focus:bg-studio"
            aria-label={`${variant.size} ${variant.color} stock`}
          />
          <button
            type="button"
            disabled={pending}
            className="px-2 py-1 text-neutral-600 hover:bg-studio disabled:opacity-30"
            onClick={() => save(Number(value) + 1)}
            aria-label={`Increase ${variant.size} ${variant.color} stock by 1`}
          >
            +1
          </button>
        </div>
        <button
          type="button"
          disabled={pending || !variant.id || !dirty}
          className={`w-12 shrink-0 px-1 py-1 text-[10px] font-semibold uppercase tracking-wider ${dirty ? 'bg-ink text-white' : 'text-neutral-300'}`}
          onClick={() => save(value)}
        >
          Save
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
