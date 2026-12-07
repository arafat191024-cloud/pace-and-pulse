import { useState } from 'react'
import { formatBdt } from '../../lib/format'
import { COURIERS, REVIEW_STATUSES, matchProduct, statusLabel } from '../../lib/orderDesk'

function Shell({ title, onClose, wide, children }) {
  return (
    <div className="no-print fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className={`max-h-[90vh] w-full overflow-y-auto bg-white p-5 shadow-xl ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">
            Close
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}

export function ApproveModal({ order, onClose, onSave, pending }) {
  const [status, setStatus] = useState(order.status === 'pending' || order.status === 'confirmed' ? 'approved' : order.status || 'approved')
  const [courier, setCourier] = useState(order.courier_name || 'Steadfast')
  const [tags, setTags] = useState((order.tags || []).join(', '))
  const [note, setNote] = useState(order.admin_note || '')

  return (
    <Shell title="Approve / Update Order" onClose={onClose}>
      <p className="text-sm font-semibold">#{order.order_number}</p>
      <p className="mt-1 text-sm text-neutral-600">
        {order.customer_name} · {order.phone}
      </p>
      <label className="mt-4 block text-sm">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Status</span>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="w-full border border-line bg-white px-3 py-2">
          {REVIEW_STATUSES.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
          {!REVIEW_STATUSES.some(([id]) => id === status) && <option value={status}>{statusLabel(status)}</option>}
        </select>
      </label>
      <label className="mt-3 block text-sm">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Assign courier</span>
        <select value={courier} onChange={(event) => setCourier(event.target.value)} className="w-full border border-line bg-white px-3 py-2">
          {COURIERS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-sm">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Tags</span>
        <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Urgent, Call Before Delivery" className="w-full border border-line px-3 py-2" />
      </label>
      <label className="mt-3 block text-sm">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Internal note</span>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} className="min-h-24 w-full border border-line px-3 py-2" />
      </label>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          onSave({
            status,
            courier_name: courier,
            tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
            admin_note: note,
            action: 'approve',
          })
        }
        className="mt-4 w-full bg-ink px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white disabled:opacity-40"
      >
        {pending ? 'Saving…' : 'Approve / Save Order'}
      </button>
    </Shell>
  )
}

export function NoteModal({ order, onClose, onSave, pending }) {
  const [note, setNote] = useState(order.admin_note || '')
  return (
    <Shell title="Internal note" onClose={onClose}>
      <p className="text-sm text-neutral-600">#{order.order_number}</p>
      <textarea value={note} onChange={(event) => setNote(event.target.value)} className="mt-3 min-h-28 w-full border border-line px-3 py-2 text-sm" placeholder="Courier tracking ID or call verification" />
      <button
        type="button"
        disabled={pending}
        onClick={() => onSave({ status: order.status, courier_name: order.courier_name, tags: order.tags, admin_note: note, action: 'note' })}
        className="mt-4 bg-ink px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white disabled:opacity-40"
      >
        Save note
      </button>
    </Shell>
  )
}

export function HistoryModal({ order, onClose }) {
  const entries = [...(order.activity_log || [])].reverse()
  return (
    <Shell title="Order history" onClose={onClose}>
      <p className="text-sm text-neutral-600">#{order.order_number}</p>
      {!entries.length && <p className="mt-4 text-sm text-neutral-500">No status or edit history yet.</p>}
      <ol className="mt-4 space-y-3">
        {entries.map((entry, index) => (
          <li key={`${entry.at}-${index}`} className="border-l-2 border-line pl-3 text-sm">
            <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">{entry.at ? new Date(entry.at).toLocaleString() : 'Undated'}</p>
            <p className="mt-1 font-medium">{entry.action || 'update'}</p>
            <p className="text-neutral-600">
              {statusLabel(entry.from)} → {statusLabel(entry.to)}
              {entry.courier ? ` · ${entry.courier}` : ''}
            </p>
            {entry.note && <p className="text-neutral-700">{entry.note}</p>}
          </li>
        ))}
      </ol>
    </Shell>
  )
}

export function LineItemModal({ order, catalog, onClose, onSave, pending }) {
  const [lines, setLines] = useState(() =>
    (order.items || []).map((item) => ({
      productId: item.productId,
      product_name: item.product_name,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
  )
  const [productId, setProductId] = useState(catalog[0]?.id || '')
  const product = catalog.find((item) => item.id === productId)
  const [variantKey, setVariantKey] = useState('')
  const [qty, setQty] = useState(1)

  function patch(index, partial) {
    setLines((current) => current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...partial } : line)))
  }

  return (
    <Shell title="Edit line items" onClose={onClose} wide>
      <p className="text-sm text-neutral-600">#{order.order_number}. Saving recalculates the COD total and adjusts stock when this order is already approved.</p>
      <div className="mt-4 space-y-3">
        {lines.map((line, index) => {
          const match = matchProduct(line, catalog)
          const variants = match?.variants || []
          return (
            <div key={`${line.product_name}-${index}`} className="grid gap-2 border border-line p-3 sm:grid-cols-[1fr_90px_auto]">
              <div>
                <p className="text-sm font-medium">{line.product_name}</p>
                {variants.length ? (
                  <select
                    className="mt-2 w-full border border-line bg-white px-2 py-2 text-sm"
                    value={`${line.size}|||${line.color}`}
                    onChange={(event) => {
                      const [size, color] = event.target.value.split('|||')
                      patch(index, { size, color, productId: match.id })
                    }}
                  >
                    {variants.map((variant) => (
                      <option key={`${variant.size}-${variant.color}`} value={`${variant.size}|||${variant.color}`}>
                        {variant.size} / {variant.color} · {variant.stock_quantity} in stock
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input className="border border-line px-2 py-2 text-sm" value={line.size} onChange={(event) => patch(index, { size: event.target.value })} />
                    <input className="border border-line px-2 py-2 text-sm" value={line.color} onChange={(event) => patch(index, { color: event.target.value })} />
                  </div>
                )}
              </div>
              <input type="number" min="1" className="border border-line px-2 py-2 text-sm" value={line.quantity} onChange={(event) => patch(index, { quantity: event.target.value })} />
              <button type="button" className="text-xs uppercase tracking-wider" onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}>
                Remove
              </button>
            </div>
          )
        })}
      </div>
      <div className="mt-4 grid gap-2 border border-dashed border-line p-3 sm:grid-cols-[1fr_1fr_80px_auto]">
        <select className="border border-line bg-white px-2 py-2 text-sm" value={productId} onChange={(event) => { setProductId(event.target.value); setVariantKey('') }}>
          {catalog.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select className="border border-line bg-white px-2 py-2 text-sm" value={variantKey} onChange={(event) => setVariantKey(event.target.value)}>
          <option value="">Size / color</option>
          {(product?.variants || []).map((variant) => (
            <option key={`${variant.size}-${variant.color}`} value={`${variant.size}|||${variant.color}`}>
              {variant.size} / {variant.color}
            </option>
          ))}
        </select>
        <input type="number" min="1" className="border border-line px-2 py-2 text-sm" value={qty} onChange={(event) => setQty(event.target.value)} />
        <button
          type="button"
          className="border border-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]"
          onClick={() => {
            if (!product || !variantKey) return
            const [size, color] = variantKey.split('|||')
            setLines((current) => [
              ...current,
              { productId: product.id, product_name: product.name, size, color, quantity: Number(qty) || 1, unit_price: product.price },
            ])
          }}
        >
          Add
        </button>
      </div>
      <p className="mt-3 text-sm">
        New total {formatBdt(lines.reduce((sum, line) => sum + Number(line.unit_price) * Number(line.quantity || 0), 0))} before delivery and promo.
      </p>
      <button type="button" disabled={pending} onClick={() => onSave(lines)} className="mt-4 bg-ink px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white disabled:opacity-40">
        {pending ? 'Saving…' : 'Save line items'}
      </button>
    </Shell>
  )
}
