import { quoteOrder } from './commerce'
import { formatBdt, isUuid, zoneLabel } from './format'
import { adjustStockLines } from './inventory'
import { formatAddress } from './locations'
import { friendlyError, supabase } from './supabase'

const RESTOCK = new Set(['cancelled', 'returned'])

export function orderTotals(items, zone, options) {
  return quoteOrder(items, zone, options)
}

const ORDER_MEMORY = 'pp-orders'

export function rememberOrder(order) {
  sessionStorage.setItem('pp-last-order', JSON.stringify(order))
  const current = readRememberedOrders().filter((item) => item.order_number !== order.order_number)
  localStorage.setItem(ORDER_MEMORY, JSON.stringify([order, ...current].slice(0, 40)))
}

export function readRememberedOrders() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ORDER_MEMORY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function courierText(order) {
  return [
    `Name: ${order.customer_name}`,
    `Phone: ${order.phone}`,
    `Upazila: ${order.upazila || ''}`,
    `District: ${order.district || ''}`,
    `Address: ${order.address || ''}`,
    `COD Amount: ${formatBdt(order.total)}`,
  ].join('\n')
}

export function whatsAppLink(order) {
  const lines = (order.items || []).map(
    (item) =>
      `- ${item.product_name} / ${item.color} / ${item.size} × ${item.quantity} — ${formatBdt(item.unit_price * item.quantity)}`,
  )
  const text = [
    `Pace & Pulse order ${order.order_number}`,
    `Name: ${order.customer_name}`,
    `Phone: ${order.phone}`,
    `Address: ${formatAddress(order, 'en')}`,
    `Zone: ${zoneLabel(order.delivery_zone)}`,
    'Items:',
    ...lines,
    `Total COD: ${formatBdt(order.total)}`,
  ].join('\n')
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`
}

export async function placeOrder({ customer, items, promo, threshold }) {
  const options = { promo, threshold }
  if (!supabase) {
    throw new Error('Supabase is not configured. Restart the dev server so the .env file is loaded.')
  }
  if (!items.length) throw new Error('Add a product before placing the order.')

  const totals = orderTotals(items, customer.zone, { threshold: options.threshold, promo: options.promo })
  const orderNumber = `PP${Date.now().toString().slice(-8)}`
  const payload = {
    order_number: orderNumber,
    customer_name: customer.name,
    phone: customer.phone,
    address: customer.address,
    district: customer.district,
    upazila: customer.upazila,
    delivery_zone: customer.zone,
    delivery_charge: totals.fee,
    total_amount: totals.total,
    promo_code: options.promo?.code || null,
    discount_amount: totals.promoOff,
    status: 'pending',
  }

  const inserted = await supabase.from('orders').insert(payload).select('*').single()
  if (inserted.error) throw new Error(friendlyError(inserted.error))

  const order = inserted.data
  const rows = items.map((item) => ({
    order_id: order.id,
    product_title: `${item.name} / ${item.color} / ${item.size}`,
    quantity: item.quantity,
    unit_price: item.unitPrice,
    size: String(item.size || ''),
    color_name: item.color || '',
    variant_info: JSON.stringify({
      product_id: isUuid(item.productId) ? item.productId : null,
      color: item.color || '',
      size: String(item.size || ''),
    }),
    product_name: item.name,
    color: item.color,
    productId: item.productId,
  }))

  const itemsResult = await supabase.from('order_items').insert(
    rows.map(({ product_name, color, productId, ...row }) => row),
  )
  if (itemsResult.error) throw new Error(friendlyError(itemsResult.error))

  try {
    await adjustStockLines(rows, -1)
  } catch {
    // The order is already saved. Stock can be corrected from the inventory list.
  }

  return {
    ...order,
    order_number: order.order_number || orderNumber,
    customer_name: order.customer_name || customer.name,
    phone: order.phone || customer.phone,
    address: order.address || customer.address,
    district: order.district || customer.district,
    upazila: order.upazila || customer.upazila,
    delivery_zone: order.delivery_zone || customer.zone,
    delivery_fee: order.delivery_charge ?? order.delivery_fee ?? totals.fee,
    subtotal: totals.subtotal,
    promo_code: order.promo_code || options.promo?.code || null,
    promo_discount: order.discount_amount ?? totals.promoOff,
    total: order.total_amount ?? order.total ?? totals.total,
    items: rows,
  }
}

function readVariantInfo(value) {
  if (!value) return {}
  if (typeof value === 'object') return value
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function splitTitle(title) {
  const parts = String(title || '').split(' / ')
  if (parts.length >= 3) {
    return {
      product_name: parts.slice(0, -2).join(' / '),
      color: parts.at(-2),
      size: parts.at(-1),
    }
  }
  return { product_name: title || 'Item', color: '', size: '' }
}

export function normalizeOrder(order) {
  const rawItems = order.order_items || order.items || []
  const items = rawItems.map((item) => {
    const parsed = splitTitle(item.product_title)
    const info = readVariantInfo(item.variant_info)
    return {
      ...parsed,
      ...item,
      product_name: item.product_name || parsed.product_name,
      product_id: info.product_id || null,
      productId: info.product_id || null,
      color: item.color_name || item.color || info.color || parsed.color,
      size: item.size || info.size || parsed.size,
      unit_price: Number(item.unit_price ?? item.price ?? 0),
      quantity: Number(item.quantity ?? 1),
    }
  })
  const itemSubtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)
  const total = Number(order.total_amount ?? order.total ?? itemSubtotal)
  const promo = Number(order.discount_amount ?? order.promo_discount ?? 0)
  const storedFee = order.delivery_charge ?? order.delivery_fee
  const delivery = storedFee == null ? Math.max(0, total - itemSubtotal) : Number(storedFee)
  const subtotal = items.length
    ? Number(order.subtotal ?? itemSubtotal)
    : Number(order.subtotal ?? Math.max(0, total - delivery + promo))
  return {
    ...order,
    total,
    subtotal,
    delivery_fee: delivery,
    items,
  }
}

export async function loadOrders() {
  if (!supabase) throw new Error('Supabase is not configured.')
  const embedded = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })

  if (!embedded.error) return (embedded.data || []).map(normalizeOrder)

  const plain = await supabase.from('orders').select('*').order('created_at', { ascending: false })
  if (plain.error) throw new Error(friendlyError(plain.error))

  const items = await supabase.from('order_items').select('*')
  const rows = plain.data || []
  if (items.error) return rows.map(normalizeOrder)
  return rows
    .map((order) => ({
      ...order,
      order_items: (items.data || []).filter((item) => item.order_id === order.id),
    }))
    .map(normalizeOrder)
}

export async function searchOrders(query) {
  const needle = String(query || '').trim()
  const local = readRememberedOrders()
    .filter((order) => order.order_number?.toLowerCase() === needle.toLowerCase() || order.phone === needle)
    .map(normalizeOrder)

  if (!needle) return { orders: [], error: '' }
  if (!supabase) return { orders: local, error: '' }

  const [byNumber, byPhone] = await Promise.all([
    supabase.from('orders').select('*, order_items(*)').eq('order_number', needle),
    supabase.from('orders').select('*, order_items(*)').eq('phone', needle),
  ])
  const remoteError = byNumber.error || byPhone.error
  const remote = [...(byNumber.data || []), ...(byPhone.data || [])].map(normalizeOrder)
  const seen = new Set()
  const orders = [...remote, ...local].filter((order) => {
    const key = order.order_number || order.id
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (remoteError && !orders.length) return { orders: [], error: friendlyError(remoteError) }
  return { orders, error: '' }
}

export async function updateOrderStatus(order, status) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const before = RESTOCK.has(order.status)
  const after = RESTOCK.has(status)
  const delta = before === after ? 0 : after ? 1 : -1
  if (delta) await adjustStockLines(order.items || [], delta)
  const result = await supabase.from('orders').update({ status }).eq('id', order.id).select('*').single()
  if (result.error) {
    if (delta) await adjustStockLines(order.items || [], -delta).catch(() => {})
    throw new Error(friendlyError(result.error))
  }
  return result.data
}

export async function updateOrderNote(id, adminNote) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const result = await supabase.from('orders').update({ admin_note: adminNote }).eq('id', id).select('id, admin_note').single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}
