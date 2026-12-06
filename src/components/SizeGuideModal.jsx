import { X } from 'lucide-react'
import { useEffect } from 'react'

const ROWS = [
  ['40', '6', '25.0'],
  ['41', '7', '25.7'],
  ['42', '8', '26.5'],
  ['43', '9', '27.3'],
  ['44', '10', '28.0'],
]

export default function SizeGuideModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        className="w-full max-w-md bg-white p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Fit</p>
            <h2 id="size-guide-title" className="mt-1 text-xl font-semibold tracking-tight">
              Size guide
            </h2>
          </div>
          <button type="button" aria-label="Close size guide" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="mt-3 text-sm leading-6 text-neutral-600">
          Footwear sizing for Pace & Pulse. If you are between sizes, choose the larger one. Watches ship in a standard case.
        </p>
        <table className="mt-5 w-full text-left text-sm">
          <thead className="text-[11px] uppercase tracking-[0.16em] text-neutral-500">
            <tr>
              <th className="pb-2 font-semibold">EU</th>
              <th className="pb-2 font-semibold">UK</th>
              <th className="pb-2 font-semibold">CM</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row[0]} className="border-t border-line">
                {row.map((cell) => (
                  <td key={cell} className="py-2.5">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
