import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import Invoice from '../Invoice'
import { loadInventory } from '../../lib/inventory'
import { ORDER_TABS, statusBucket } from '../../lib/orderDesk'
import { useCatalog } from '../../context/CatalogContext'
import { clearTestOrders, courierText, deleteOrder, loadOrders, replaceOrderItems, saveOrderReview, setOrderPriority } from '../../lib/orders'
import OrderCard from './OrderCard'
import { ApproveModal, HistoryModal, LineItemModal, NoteModal } from './OrderModals'

export default function OrdersPanel() {
  const { refresh: refreshStorefront } = useCatalog()
  const [orders, setOrders] = useState([])
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [priorityOnly, setPriorityOnly] = useState(false)
  const [checked, setChecked] = useState({})
  const [copied, setCopied] = useState('')
  const [pending, setPending] = useState(false)
  const [modal, setModal] = useState(null)
  const [printOrders, setPrintOrders] = useState([])
  const [bulkStatus, setBulkStatus] = useState('approved')
  const [confirmClear, setConfirmClear] = useState(false)

  async function refresh() {
    const [rows, products] = await Promise.all([loadOrders(), loadInventory().catch(() => [])])
    setOrders(rows)
    setCatalog(products)
    await refreshStorefront()
  }

  useEffect(() => {
    let active = true
    refresh()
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
    if (!printOrders.length) return undefined
    document.body.classList.add('printing-memo')
    const timer = window.setTimeout(() => window.print(), 80)
    function done() {
      document.body.classList.remove('printing-memo')
      setPrintOrders([])
    }
    window.addEventListener('afterprint', done)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('afterprint', done)
      document.body.classList.remove('printing-memo')
    }
  }, [printOrders])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return orders.filter((order) => {
      const bucket = statusBucket(order.status)
      const statusMatch = status === 'all' || bucket === status
      const haystack = [order.order_number, order.phone, order.customer_name, order.district, order.upazila, ...(order.tags || [])]
        .join(' ')
        .toLowerCase()
      const priorityMatch = !priorityOnly || order.is_priority
      return statusMatch && priorityMatch && (!needle || haystack.includes(needle))
    })
  }, [orders, status, query, priorityOnly])

  const selected = visible.filter((order) => checked[order.id])

  async function run(action) {
    setPending(true)
    setError('')
    try {
      await action()
      await refresh()
      setModal(null)
    } catch (err) {
      setError(err.message || 'Could not update the order.')
    } finally {
      setPending(false)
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

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2 overflow-x-auto">
          {ORDER_TABS.map(([id, label]) => {
            const count = id === 'all' ? orders.length : orders.filter((order) => statusBucket(order.status) === id).length
            return (
              <button
                key={id}
                type="button"
                onClick={() => setStatus(id)}
                className={`shrink-0 border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                  status === id ? 'border-ink bg-ink text-white' : 'border-line'
                }`}
              >
                {label} {count}
              </button>
            )
          })}
        </div>
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search order, phone, name, district, or tag"
            className="w-full border border-line px-3 py-2 text-sm outline-none focus:border-ink md:max-w-sm"
          />
          <button
            type="button"
            onClick={() => setPriorityOnly((current) => !current)}
            className={`shrink-0 border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${priorityOnly ? 'border-gold bg-gold/15' : 'border-line'}`}
          >
            Priority
          </button>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={visible.length > 0 && visible.every((order) => checked[order.id])}
              onChange={(event) => {
                const next = { ...checked }
                visible.forEach((order) => {
                  next[order.id] = event.target.checked
                })
                setChecked(next)
              }}
            />
            Select visible
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!confirmClear ? (
            <button
              type="button"
              disabled={!orders.length || pending}
              onClick={() => setConfirmClear(true)}
              className="border border-rose-200 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-rose-800 disabled:opacity-40"
            >
              Clear test orders
            </button>
          ) : (
            <span className="flex flex-wrap items-center gap-2 border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
              Delete {orders.length} order{orders.length === 1 ? '' : 's'} and restore held stock?
              <button
                type="button"
                disabled={pending}
                className="bg-rose-800 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-40"
                onClick={() =>
                  run(async () => {
                    await clearTestOrders(orders)
                    setConfirmClear(false)
                  })
                }
              >
                Clear
              </button>
              <button type="button" className="underline" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
            </span>
          )}
          <button type="button" disabled={!selected.length} onClick={() => setPrintOrders(selected)} className="border border-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] disabled:opacity-40">
            Bulk print memo
          </button>
          <select value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value)} className="border border-line bg-white px-2 py-2 text-sm">
            {ORDER_TABS.filter(([id]) => id !== 'all').map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selected.length || pending}
            onClick={() => {
              if (!window.confirm(`Update ${selected.length} order${selected.length === 1 ? '' : 's'} to ${bulkStatus}?`)) return
              run(async () => {
                for (const order of selected) await saveOrderReview(order, { status: bulkStatus, action: 'bulk-status' })
              })
            }}
            className="bg-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-40"
          >
            Bulk status
          </button>
          <span className="text-xs text-neutral-500">{selected.length} selected</span>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {!visible.length && <p className="mt-8 text-sm text-neutral-500">No orders match this view.</p>}
      <div className="mt-4 space-y-4">
        {visible.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            orders={orders}
            catalog={catalog}
            checked={Boolean(checked[order.id])}
            copied={copied === order.id}
            onCheck={(value) => setChecked((current) => ({ ...current, [order.id]: value }))}
            onCopy={() => copyInfo(order)}
            onPrint={() => setPrintOrders([order])}
            onApprove={() => setModal({ type: 'approve', order })}
            onNote={() => setModal({ type: 'note', order })}
            onHistory={() => setModal({ type: 'history', order })}
            onEdit={() => setModal({ type: 'items', order })}
            onPriority={() => run(() => setOrderPriority(order, !order.is_priority))}
            onCancel={() => {
              if (!window.confirm(`Cancel ${order.order_number}? Stock held for this order will be restored.`)) return
              run(() => saveOrderReview(order, { status: 'cancelled', action: 'cancel' }))
            }}
            onDelete={() => {
              if (!window.confirm(`Delete ${order.order_number}? Stock held for this order will be restored.`)) return
              run(() => deleteOrder(order))
            }}
            onCourier={(courier_name) => run(() => saveOrderReview(order, { status: order.status, courier_name, tags: order.tags, admin_note: order.admin_note, action: 'courier' }))}
          />
        ))}
      </div>

      {modal?.type === 'approve' && (
        <ApproveModal order={modal.order} pending={pending} onClose={() => setModal(null)} onSave={(patch) => run(() => saveOrderReview(modal.order, patch))} />
      )}
      {modal?.type === 'note' && (
        <NoteModal order={modal.order} pending={pending} onClose={() => setModal(null)} onSave={(patch) => run(() => saveOrderReview(modal.order, patch))} />
      )}
      {modal?.type === 'history' && <HistoryModal order={modal.order} onClose={() => setModal(null)} />}
      {modal?.type === 'items' && (
        <LineItemModal
          order={modal.order}
          catalog={catalog}
          pending={pending}
          onClose={() => setModal(null)}
          onSave={(lines) => run(() => replaceOrderItems(modal.order, lines))}
        />
      )}

      {!!printOrders.length &&
        createPortal(
          <div className="print-sheet">
            {printOrders.map((order) => (
              <Invoice key={order.id} order={order} />
            ))}
          </div>,
          document.body,
        )}
    </div>
  )
}
