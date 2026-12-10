export const ORDER_TABS = [
  ['all', 'All'],
  ['pending', 'Pending'],
  ['on_hold', 'On Hold'],
  ['approved', 'Approved'],
  ['awaiting_stock', 'Awaiting Stock'],
  ['processing', 'Processing'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
  ['returned', 'Returned'],
]

export const REVIEW_STATUSES = [
  ['approved', 'Approved'],
  ['processing', 'Processing'],
  ['on_hold', 'On Hold / Require Followup'],
  ['awaiting_stock', 'Awaiting Stock'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered'],
]

export const COURIERS = ['Steadfast', 'Pathao', 'RedX', 'Self Delivery', 'Inside Dhaka Rider']

const LABELS = {
  pending: 'Pending',
  on_hold: 'On Hold',
  approved: 'Approved',
  confirmed: 'Approved',
  processing: 'Processing',
  awaiting_stock: 'Awaiting Stock',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
}

const PILLS = {
  pending: 'bg-amber-100 text-amber-950',
  on_hold: 'bg-orange-100 text-orange-950',
  approved: 'bg-sky-100 text-sky-950',
  confirmed: 'bg-sky-100 text-sky-950',
  processing: 'bg-indigo-100 text-indigo-950',
  awaiting_stock: 'bg-yellow-100 text-yellow-950',
  shipped: 'bg-violet-100 text-violet-950',
  delivered: 'bg-emerald-100 text-emerald-950',
  cancelled: 'bg-neutral-200 text-neutral-700',
  returned: 'bg-rose-100 text-rose-950',
}

export function statusBucket(status) {
  if (status === 'confirmed') return 'approved'
  return status || 'pending'
}

export function statusLabel(status) {
  return LABELS[status] || status || 'Pending'
}

export function statusPill(status) {
  return PILLS[status] || 'bg-neutral-100 text-neutral-800'
}

export function ordinal(value) {
  const n = Number(value) || 0
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  if (n % 10 === 1) return `${n}st`
  if (n % 10 === 2) return `${n}nd`
  if (n % 10 === 3) return `${n}rd`
  return `${n}th`
}

export function repeatRank(order, orders) {
  const same = orders
    .filter((item) => item.phone && item.phone === order.phone)
    .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
  const index = same.findIndex((item) => item.id === order.id)
  return ordinal(index >= 0 ? index + 1 : 1)
}

export function whatsAppChat(phone, orderNumber) {
  const digits = String(phone || '').replace(/\D/g, '')
  const international = digits.startsWith('880') ? digits : digits.replace(/^0/, '880')
  const text = encodeURIComponent(`Pace & Pulse order ${orderNumber || ''}`.trim())
  return `https://wa.me/${international}?text=${text}`
}

export function matchProduct(item, catalog) {
  return (
    catalog.find((product) => product.id === item.productId || product.id === item.product_id) ||
    catalog.find((product) => product.name === item.product_name) ||
    null
  )
}

export function variantStock(item, catalog) {
  const product = matchProduct(item, catalog)
  if (!product) return null
  const variant = product.variants.find(
    (entry) => String(entry.size) === String(item.size) && String(entry.color).toLowerCase() === String(item.color || '').toLowerCase(),
  )
  return variant ? Number(variant.stock_quantity) : null
}
