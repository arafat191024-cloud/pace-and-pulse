import { Check, Copy, Printer } from 'lucide-react'
import { formatBdt } from '../../lib/format'
import { formatAddress } from '../../lib/locations'
import { COURIERS, repeatRank, statusLabel, statusPill, variantStock, whatsAppChat } from '../../lib/orderDesk'

function StockBadge({ item, catalog }) {
  const stock = variantStock(item, catalog)
  const ready = stock != null && stock > 0
  return (
    <span className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${ready ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>
      {ready ? `${stock} available` : 'not in stock'}
    </span>
  )
}

export default function OrderCard({
  order,
  orders,
  catalog,
  checked,
  onCheck,
  copied,
  onCopy,
  onPrint,
  onApprove,
  onNote,
  onPriority,
  onEdit,
  onCancel,
  onDelete,
  onHistory,
  onCourier,
}) {
  const items = order.items || []
  const qty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  const phone = order.phone || ''

  return (
    <article className={`border border-line bg-white ${order.is_priority ? '!border-l-4 !border-l-gold bg-amber-50/40' : ''}`}>
      <div className="grid gap-4 p-4 lg:grid-cols-4">
        <div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={checked} onChange={(event) => onCheck(event.target.checked)} />
            <span className="font-semibold">#{order.order_number || order.id}</span>
            <span className="bg-ink px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">{repeatRank(order, orders)}</span>
          </label>
          <p className="mt-2 text-xs text-neutral-500">{order.created_at ? new Date(order.created_at).toLocaleString() : 'No date'}</p>
          <p className="mt-2 text-sm font-medium">{order.customer_name}</p>
          {phone && (
            <a href={`tel:${phone}`} className="text-sm text-sky-800 underline">
              {phone}
            </a>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            {(order.tags || []).map((tag) => (
              <span key={tag} className="bg-studio px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold">{order.customer_name}</p>
          <p className="mt-2 text-sm leading-6 text-neutral-700">{formatAddress(order, 'en')}</p>
          {phone && (
            <a href={`tel:${phone}`} className="mt-2 inline-block text-sm text-sky-800 underline">
              {phone}
            </a>
          )}
        </div>

        <div>
          <span className={`inline-block px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${statusPill(order.status)}`}>
            {statusLabel(order.status)}
          </span>
          <p className="mt-3 text-lg font-semibold">{formatBdt(order.total)}</p>
          <p className="mt-1 text-xs text-neutral-600">
            {items.length} item{items.length === 1 ? '' : 's'} · {qty} qty
          </p>
          {order.promo_code && <p className="mt-2 inline-block bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink">{order.promo_code}</p>}
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
            Courier
            <select
              value={order.courier_name || ''}
              onChange={(event) => onCourier(event.target.value)}
              className="mt-1 w-full border border-line bg-white px-2 py-2 text-sm font-medium normal-case tracking-normal text-ink"
            >
              <option value="">Unassigned</option>
              {COURIERS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em]">Cash on Delivery</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={onCopy} className="inline-flex items-center gap-1 border border-ink px-2 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]">
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy Courier Info'}
            </button>
            <button type="button" onClick={onPrint} className="inline-flex items-center gap-1 border border-ink px-2 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]">
              <Printer size={13} />
              Print Memo
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
        <button type="button" onClick={onApprove} className="bg-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white">
          ✓ Approve
        </button>
        {phone && (
          <a href={`tel:${phone}`} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
            📞 Call
          </a>
        )}
        {phone && (
          <a href={whatsAppChat(phone, order.order_number)} target="_blank" rel="noreferrer" className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
            WhatsApp
          </a>
        )}
        <button type="button" onClick={onNote} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
          💬 Note
        </button>
        <button type="button" onClick={onPriority} className={`border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${order.is_priority ? 'border-gold bg-gold/15' : 'border-line'}`}>
          🚩 Priority
        </button>
        <button type="button" onClick={onEdit} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
          ☰ Edit line item(s)
        </button>
        {order.status !== 'cancelled' && (
          <button type="button" onClick={onCancel} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
            🚫 Cancel
          </button>
        )}
        <button type="button" onClick={onDelete} className="border border-rose-200 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-rose-800">
          Delete
        </button>
        <button type="button" onClick={onHistory} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
          🕒 History
        </button>
      </div>

      <div className="border-t border-line px-4 py-3">
        {!items.length && <p className="text-sm text-neutral-500">No line items on this order.</p>}
        {!!items.length && (
          <>
            <div className="hidden md:block">
              <table className="w-full text-left text-sm">
                <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">
                  <tr>
                    <th className="pb-2 font-semibold">Item</th>
                    <th className="pb-2 font-semibold">Stock</th>
                    <th className="pb-2 text-right font-semibold">Regular</th>
                    <th className="pb-2 text-right font-semibold">Sale</th>
                    <th className="pb-2 text-right font-semibold">Qty</th>
                    <th className="pb-2 text-right font-semibold">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                    const product = catalog.find((entry) => entry.id === item.productId || entry.name === item.product_name)
                    const regular = product?.compareAt || item.unit_price
                    return (
                      <tr key={`${item.product_name}-${index}`} className="border-t border-line">
                        <td className="py-2 pr-2">
                          <span className="font-medium">{item.product_name}</span>
                          <span className="block text-xs text-neutral-500">
                            {item.size} / {item.color}
                          </span>
                        </td>
                        <td className="py-2">
                          <StockBadge item={item} catalog={catalog} />
                        </td>
                        <td className="py-2 text-right text-neutral-500">{formatBdt(regular)}</td>
                        <td className="py-2 text-right">{formatBdt(item.unit_price)}</td>
                        <td className="py-2 text-right">{item.quantity}</td>
                        <td className="py-2 text-right font-medium">{formatBdt(Number(item.unit_price) * Number(item.quantity))}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <ul className="space-y-3 md:hidden">
              {items.map((item, index) => {
                const product = catalog.find((entry) => entry.id === item.productId || entry.name === item.product_name)
                const regular = product?.compareAt || item.unit_price
                return (
                  <li key={`${item.product_name}-${index}`} className="border border-line p-3 text-sm">
                    <p className="font-medium">{item.product_name}</p>
                    <p className="text-xs text-neutral-500">
                      {item.size} / {item.color}
                    </p>
                    <div className="mt-2">
                      <StockBadge item={item} catalog={catalog} />
                    </div>
                    <p className="mt-2 text-neutral-600">
                      {formatBdt(regular)} regular · {formatBdt(item.unit_price)} sale · qty {item.quantity}
                    </p>
                    <p className="font-medium">{formatBdt(Number(item.unit_price) * Number(item.quantity))}</p>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </article>
  )
}
