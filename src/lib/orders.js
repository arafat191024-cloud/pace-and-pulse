import { quoteOrder } from './commerce'
import { formatBdt, zoneLabel } from './format'
import { friendlyError, supabase } from './supabase'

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
    `Address: ${order.address}`,
    `COD Total: ${formatBdt(order.total)}`,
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
    `Address: ${order.address}`,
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
    product_name: item.name,
    size: item.size,
    color: item.color,
  }))

  const itemsResult = await supabase.from('order_items').insert(
    rows.map(({ product_name, size, color, ...row }) => row),
  )
  if (itemsResult.error) throw new Error(friendlyError(itemsResult.error))

  return {
    ...order,
    order_number: order.order_number || orderNumber,
    customer_name: order.customer_name || customer.name,
    phone: order.phone || customer.phone,
    address: order.address || customer.address,
    delivery_zone: order.delivery_zone || customer.zone,
    delivery_fee: order.delivery_charge ?? order.delivery_fee ?? totals.fee,
    subtotal: totals.subtotal,
    promo_code: order.promo_code || options.promo?.code || null,
    promo_discount: order.discount_amount ?? totals.promoOff,
    total: order.total_amount ?? order.total ?? totals.total,
    items: rows,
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
    return {
      ...parsed,
      ...item,
      product_name: item.product_name || parsed.product_name,
      color: item.color || parsed.color,
      size: item.size || parsed.size,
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

export async function updateOrderStatus(id, status) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const result = await supabase.from('orders').update({ status }).eq('id', id).select('*').single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}
