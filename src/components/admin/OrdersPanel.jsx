import { Check, Copy, Printer } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import Invoice from '../Invoice'
import { formatBdt } from '../../lib/format'
import { formatAddress } from '../../lib/locations'
import { courierText, loadOrders, updateOrderNote, updateOrderStatus } from '../../lib/orders'

const STATUSES = [
  ['pending', 'Pending'],
  ['confirmed', 'Confirmed'],
  ['processing', 'Processing / Packed'],
  ['shipped', 'Shipped / Out for Delivery'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
  ['returned', 'Returned'],
]

const NEXT = {
  pending: ['confirmed', 'Confirm'],
  confirmed: ['processing', 'Mark packed'],
  processing: ['shipped', 'Mark shipped'],
  shipped: ['delivered', 'Mark delivered'],
}

export default function OrdersPanel() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState('')
  const [saving, setSaving] = useState('')
  const [memo, setMemo] = useState(null)
  const [notes, setNotes] = useState({})
  const [noteSaved, setNoteSaved] = useState('')

  useEffect(() => {
    let active = true
    loadOrders()
      .then((rows) => {
        if (active) setOrders(rows)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!copied) return undefined
    const timer = setTimeout(() => setCopied(''), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  useEffect(() => {
    if (!memo) return undefined
    document.body.classList.add('printing-memo')
    const timer = window.setTimeout(() => window.print(), 80)
    function done() {
      document.body.classList.remove('printing-memo')
      setMemo(null)
    }
    window.addEventListener('afterprint', done)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('afterprint', done)
      document.body.classList.remove('printing-memo')
    }
  }, [memo])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return orders.filter((order) => {
      const statusMatch = status === 'all' || order.status === status
      const haystack = `${order.order_number || ''} ${order.phone || ''}`.toLowerCase()
      return statusMatch && (!needle || haystack.includes(needle))
    })
  }, [orders, status, query])

  async function changeStatus(order, next) {
    const previous = order.status
    setSaving(order.id)
    setOrders((current) => current.map((item) => (item.id === order.id ? { ...item, status: next } : item)))
    try {
      await updateOrderStatus(order, next)
    } catch (err) {
      setOrders((current) => current.map((item) => (item.id === order.id ? { ...item, status: previous } : item)))
      setError(err.message)
    } finally {
      setSaving('')
    }
  }

  async function saveNote(order) {
    setSaving(`note-${order.id}`)
    setError('')
    try {
      const saved = await updateOrderNote(order.id, notes[order.id] ?? order.admin_note ?? '')
      setOrders((current) => current.map((item) => (item.id === order.id ? { ...item, admin_note: saved.admin_note } : item)))
      setNoteSaved(order.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving('')
    }
  }

  async function copyInfo(order) {
    const text = courierText(order)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(order.id)
  }

  if (loading) return <p className="text-sm text-neutral-500">Loading orders…</p>
  if (error && !orders.length) return <p className="max-w-xl text-sm leading-6 text-red-600">{error}</p>

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2 overflow-x-auto">
          {[['all', 'All'], ...STATUSES].map(([id, label]) => {
            const count = id === 'all' ? orders.length : orders.filter((order) => order.status === id).length
            return (
              <button
                key={id}
                type="button"
                onClick={() => setStatus(id)}
                className={`shrink-0 border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                  status === id ? 'border-ink bg-ink text-white' : 'border-line'
                }`}
              >
                {label} {count}
              </button>
            )
          })}
        </div>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search phone or order number"
          className="w-full border border-line px-3 py-2 text-sm outline-none focus:border-ink md:max-w-xs"
        />
      </div>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {!visible.length && <p className="mt-8 text-sm text-neutral-500">No orders match this view.</p>}
      <div className="mt-6 space-y-3">
        {visible.map((order) => (
          <article key={order.id} className="border border-line p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-sm font-semibold">{order.order_number || order.id}</p>
                <p className="mt-1 text-sm">{order.customer_name}</p>
                <p className="text-sm text-neutral-600">{order.phone}</p>
                <p className="mt-1 max-w-md text-sm text-neutral-600">{formatAddress(order, 'en')}</p>
                <p className="mt-2 text-sm font-medium">{formatBdt(order.total)} COD</p>
                <label className="mt-3 block max-w-md">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Internal note</span>
                  <textarea
                    className="min-h-16 w-full border border-line px-3 py-2 text-sm outline-none focus:border-ink"
                    placeholder="Courier tracking ID or call note"
                    value={notes[order.id] ?? order.admin_note ?? ''}
                    onChange={(event) => setNotes((current) => ({ ...current, [order.id]: event.target.value }))}
                  />
                </label>
                <button type="button" disabled={saving === `note-${order.id}`} onClick={() => saveNote(order)} className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] underline">
                  {noteSaved === order.id ? 'Note saved' : 'Save note'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {NEXT[order.status] && (
                  <button
                    type="button"
                    disabled={saving === order.id}
                    onClick={() => changeStatus(order, NEXT[order.status][0])}
                    className="bg-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40"
                  >
                    {NEXT[order.status][1]}
                  </button>
                )}
                {order.status !== 'cancelled' && order.status !== 'returned' && (
                  <button type="button" disabled={saving === order.id} onClick={() => changeStatus(order, 'cancelled')} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                    Cancel
                  </button>
                )}
                {order.status !== 'returned' && order.status !== 'cancelled' && (
                  <button type="button" disabled={saving === order.id} onClick={() => changeStatus(order, 'returned')} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                    Returned
                  </button>
                )}
                <select
                  value={order.status || 'pending'}
                  disabled={saving === order.id}
                  onChange={(event) => changeStatus(order, event.target.value)}
                  className="border border-line bg-white px-3 py-2 text-sm"
                >
                  {STATUSES.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => copyInfo(order)}
                  className="inline-flex items-center gap-2 border border-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]"
                >
                  {copied === order.id ? <Check size={14} /> : <Copy size={14} />}
                  {copied === order.id ? 'Copied' : 'Copy Courier Info'}
                </button>
                <button
                  type="button"
                  onClick={() => setMemo(order)}
                  className="inline-flex items-center gap-2 border border-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]"
                >
                  <Printer size={14} />
                  Print Memo
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {memo &&
        createPortal(
          <div className="print-sheet">
            <Invoice order={memo} />
          </div>,
          document.body,
        )}
    </div>
  )
}
