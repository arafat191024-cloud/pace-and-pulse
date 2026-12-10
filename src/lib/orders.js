import { quoteOrder } from './commerce'
import { formatBdt, isUuid, zoneLabel } from './format'
import { adjustStockLines, ensureStock } from './inventory'
import { formatAddress } from './locations'
import { friendlyError, supabase } from './supabase'

const RESERVED = new Set(['approved', 'confirmed', 'processing', 'shipped', 'delivered'])

export function orderIsReserved(status) {
  return RESERVED.has(status)
}

export function parseTags(value) {
  if (Array.isArray(value)) return value.map((tag) => String(tag).trim()).filter(Boolean)
  const raw = String(value || '').trim()
  if (!raw) return []
  if (raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.map((tag) => String(tag).trim()).filter(Boolean)
    } catch {
      return []
    }
  }
  return raw.split(',').map((tag) => tag.trim()).filter(Boolean)
}

function readLog(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}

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
    `Courier: ${order.courier_name || 'Cash on Delivery'}`,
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

function checkoutError(error) {
  const message = String(error?.message || error || '')
  const code = String(error?.code || error?.status || error?.statusCode || '')
  const stock = message.match(/has \d+ in stock\. Reduce the quantity before ordering\./i)
  if (stock) return stock[0]
  if (
    code === '42501' ||
    code === '401' ||
    code === '403' ||
    /permission denied|row-level security|jwt|not authorized|unauthorized/i.test(message)
  ) {
    return 'This cash-on-delivery order could not be saved. Please try again. If it still fails, message us on WhatsApp or Messenger.'
  }
  if (/schema cache|Could not find the function/i.test(message)) {
    return 'Checkout is not ready on the server yet. Please try again in a moment, or message us on WhatsApp.'
  }
  return message || 'The order could not be saved.'
}

function orderLines(items) {
  return items.map((item) => ({
    product_id: isUuid(item.productId) ? item.productId : null,
    product_name: item.name,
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
  }))
}

function placedOrder(order, orderNumber, customer, totals, options, rows) {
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
    activity_log: [{ at: new Date().toISOString(), action: 'stock', note: 'hold', to: 'pending' }],
  }

  await ensureStock(items)

  const session = await supabase.auth.getSession()
  const userId = session.data.session?.user?.id
  if (userId) payload.user_id = userId
  const lines = orderLines(items)

  const rpc = await supabase.rpc('place_cod_order', { p_order: payload, p_items: lines })
  const rpcMissing = rpc.error && /PGRST202|schema cache|Could not find the function/i.test(rpc.error.message || '')
  if (!rpc.error && rpc.data) {
    return placedOrder(rpc.data, orderNumber, customer, totals, options, lines)
  }
  if (rpc.error && !rpcMissing) throw new Error(checkoutError(rpc.error))

  let inserted = await supabase.from('orders').insert(payload).select('*').single()
  if (inserted.error && payload.user_id && /user_id/i.test(inserted.error.message || '')) {
    delete payload.user_id
    inserted = await supabase.from('orders').insert(payload).select('*').single()
  }
  if (inserted.error && payload.activity_log && /activity_log/i.test(inserted.error.message || '')) {
    delete payload.activity_log
    inserted = await supabase.from('orders').insert(payload).select('*').single()
  }
  if (inserted.error) throw new Error(checkoutError(inserted.error))

  const order = inserted.data
  const rows = lines.map((line) => ({ ...line, order_id: order.id }))

  const itemsResult = await supabase.from('order_items').insert(
    rows.map(({ product_name, product_id, ...row }) => row),
  )
  if (itemsResult.error) {
    await supabase.from('orders').delete().eq('id', order.id)
    throw new Error(checkoutError(itemsResult.error))
  }

  try {
    await adjustStockLines(items, -1)
  } catch (error) {
    await supabase.from('order_items').delete().eq('order_id', order.id)
    await supabase.from('orders').delete().eq('id', order.id)
    throw new Error(checkoutError(error))
  }

  return placedOrder(order, orderNumber, customer, totals, options, rows)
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
    tags: parseTags(order.tags),
    activity_log: readLog(order.activity_log),
    is_priority: order.is_priority === true,
    courier_name: order.courier_name || '',
  }
}

function itemRow(orderId, line) {
  const name = line.product_name || line.name || 'Item'
  const color = line.color || ''
  const size = String(line.size || '')
  return {
    order_id: orderId,
    product_title: `${name} / ${color} / ${size}`,
    quantity: Number(line.quantity) || 1,
    unit_price: Number(line.unit_price ?? line.unitPrice) || 0,
    size,
    color_name: color,
    variant_info: JSON.stringify({
      product_id: isUuid(line.productId || line.product_id) ? line.productId || line.product_id : null,
      color,
      size,
    }),
  }
}

function stockIsHeld(order) {
  const events = readLog(order.activity_log).filter((entry) => entry.action === 'stock')
  if (events.length) return events[events.length - 1].note === 'hold'
  return orderIsReserved(order.status)
}

function releasesStock(status) {
  return status === 'cancelled' || status === 'returned'
}

async function shiftReservation(order, nextStatus) {
  const held = stockIsHeld(order)
  const shouldHold = !releasesStock(nextStatus)
  if (held === shouldHold) return 0
  const delta = shouldHold ? -1 : 1
  await adjustStockLines(order.items || [], delta)
  return delta
}

export async function saveOrderReview(order, patch) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const status = patch.status || order.status || 'pending'
  const tags = Array.isArray(patch.tags) ? patch.tags.map((tag) => String(tag).trim()).filter(Boolean) : parseTags(patch.tags ?? order.tags)
  const delta = await shiftReservation(order, status)
  const entry = {
    at: new Date().toISOString(),
    action: patch.action || (status !== order.status ? 'status' : 'update'),
    from: order.status || 'pending',
    to: status,
    courier: patch.courier_name ?? order.courier_name ?? '',
    note: patch.admin_note ?? order.admin_note ?? '',
  }
  const log = [...readLog(order.activity_log), entry]
  if (delta) log.push({ at: entry.at, action: 'stock', note: delta < 0 ? 'hold' : 'release', from: order.status || 'pending', to: status })
  const result = await supabase
    .from('orders')
    .update({
      status,
      courier_name: (patch.courier_name ?? order.courier_name) || null,
      tags: tags.join(', '),
      admin_note: patch.admin_note ?? order.admin_note ?? '',
      activity_log: log,
    })
    .eq('id', order.id)
    .select('*')
    .single()
  if (result.error) {
    if (delta) await adjustStockLines(order.items || [], -delta).catch(() => {})
    throw new Error(friendlyError(result.error))
  }
  return result.data
}

export async function setOrderPriority(order, isPriority) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const entry = {
    at: new Date().toISOString(),
    action: 'priority',
    from: order.status || 'pending',
    to: order.status || 'pending',
    note: isPriority ? 'Marked urgent' : 'Cleared urgent',
  }
  const result = await supabase
    .from('orders')
    .update({
      is_priority: Boolean(isPriority),
      activity_log: [...readLog(order.activity_log), entry],
    })
    .eq('id', order.id)
    .select('*')
    .single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}

export async function replaceOrderItems(order, drafts) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const lines = drafts
    .map((line) => ({
      productId: line.productId || line.product_id || null,
      product_name: line.product_name || line.name,
      color: line.color || '',
      size: line.size || '',
      quantity: Number(line.quantity) || 0,
      unit_price: Number(line.unit_price ?? line.unitPrice) || 0,
    }))
    .filter((line) => line.product_name && line.quantity > 0)

  let swapped = false
  if (stockIsHeld(order)) {
    await adjustStockLines(order.items || [], 1)
    try {
      await ensureStock(lines)
      await adjustStockLines(lines, -1)
      swapped = true
    } catch (error) {
      await adjustStockLines(order.items || [], -1).catch(() => {})
      throw error
    }
  }

  const removed = await supabase.from('order_items').delete().eq('order_id', order.id)
  if (removed.error) {
    if (swapped) {
      await adjustStockLines(lines, 1).catch(() => {})
      await adjustStockLines(order.items || [], -1).catch(() => {})
    }
    throw new Error(friendlyError(removed.error))
  }
  if (lines.length) {
    const inserted = await supabase.from('order_items').insert(lines.map((line) => itemRow(order.id, line)))
    if (inserted.error) {
      if (swapped) {
        await adjustStockLines(lines, 1).catch(() => {})
        await adjustStockLines(order.items || [], -1).catch(() => {})
      }
      throw new Error(friendlyError(inserted.error))
    }
  }

  const subtotal = lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0)
  const discount = Math.min(Number(order.discount_amount || order.promo_discount || 0), subtotal)
  const fee = Number(order.delivery_fee ?? order.delivery_charge ?? 0)
  const entry = {
    at: new Date().toISOString(),
    action: 'items',
    from: order.status || 'pending',
    to: order.status || 'pending',
    note: `${lines.length} line(s), total ${formatBdt(Math.max(0, subtotal - discount) + fee)}`,
  }
  const result = await supabase
    .from('orders')
    .update({
      total_amount: Math.max(0, subtotal - discount) + fee,
      discount_amount: discount,
      activity_log: [...readLog(order.activity_log), entry],
    })
    .eq('id', order.id)
    .select('*')
    .single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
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

export async function listCustomerOrders(userId, phone) {
  if (!supabase) return { orders: [], error: '' }
  const jobs = []
  if (userId) jobs.push(supabase.from('orders').select('*, order_items(*)').eq('user_id', userId).order('created_at', { ascending: false }))
  if (phone) jobs.push(supabase.from('orders').select('*, order_items(*)').eq('phone', phone).order('created_at', { ascending: false }))
  if (!jobs.length) return { orders: [], error: '' }

  const results = await Promise.all(jobs)
  const rows = []
  for (const result of results) {
    if (result.error && /user_id/i.test(result.error.message || '')) continue
    if (result.error) return { orders: [], error: friendlyError(result.error) }
    rows.push(...(result.data || []))
  }

  const seen = new Set()
  const orders = rows
    .map(normalizeOrder)
    .filter((order) => {
      const key = order.id || order.order_number
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  return { orders, error: '' }
}

export async function searchOrders(query) {
  const needle = String(query || '').trim()
  const local = readRememberedOrders()
    .filter((order) => order.order_number?.toLowerCase() === needle.toLowerCase() || order.phone === needle)
    .map(normalizeOrder)

  if (!needle) return { orders: [], error: '' }
  if (!supabase) return { orders: local, error: '' }

  const lookup = await supabase.rpc('lookup_orders', { p_query: needle })
  let remote = []
  let remoteError = null
  if (!lookup.error && Array.isArray(lookup.data)) {
    remote = lookup.data.map(normalizeOrder)
  } else {
    const [byNumber, byPhone] = await Promise.all([
      supabase.from('orders').select('*, order_items(*)').eq('order_number', needle),
      supabase.from('orders').select('*, order_items(*)').eq('phone', needle),
    ])
    remoteError = byNumber.error || byPhone.error
    remote = [...(byNumber.data || []), ...(byPhone.data || [])].map(normalizeOrder)
  }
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

export async function deleteOrder(order) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const held = stockIsHeld(order)
  if (held && (order.items || []).length) {
    await adjustStockLines(order.items || [], 1)
    const marked = await supabase
      .from('orders')
      .update({
        activity_log: [...readLog(order.activity_log), { at: new Date().toISOString(), action: 'stock', note: 'release', to: 'deleted' }],
      })
      .eq('id', order.id)
    if (marked.error) {
      await adjustStockLines(order.items || [], -1).catch(() => {})
      throw new Error(friendlyError(marked.error))
    }
  }
  const items = await supabase.from('order_items').delete().eq('order_id', order.id)
  if (items.error) throw new Error(friendlyError(items.error))
  const removed = await supabase.from('orders').delete().eq('id', order.id)
  if (removed.error) throw new Error(friendlyError(removed.error))
}

export async function clearTestOrders(orders) {
  const failures = []
  for (const order of orders) {
    try {
      await deleteOrder(order)
    } catch (error) {
      failures.push(`${order.order_number || order.id}: ${error.message}`)
    }
  }
  if (failures.length) throw new Error(failures.join('\n'))
  return orders.length
}

export async function updateOrderStatus(order, status) {
  return saveOrderReview(order, { status, action: 'status' })
}

export async function updateOrderNote(id, adminNote) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const result = await supabase.from('orders').update({ admin_note: adminNote }).eq('id', id).select('id, admin_note').single()
  if (result.error) throw new Error(friendlyError(result.error))
  return result.data
}
