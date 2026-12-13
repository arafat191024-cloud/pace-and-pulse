import { supabase } from './supabase'

export const EXPENSE_CATEGORIES = [
  ['ads', 'Facebook / Ads'],
  ['transport', 'Vara / Transport'],
  ['courier', 'Courier charge'],
  ['packaging', 'Packaging'],
  ['other', 'Other'],
]

export function expenseLabel(category) {
  return EXPENSE_CATEGORIES.find(([value]) => value === category)?.[1] || category || 'Other'
}

// Which order statuses count as sales.
export const STATUS_MODES = [
  ['delivered', 'Delivered only'],
  ['active', 'Confirmed + delivered'],
  ['all', 'All placed (excl. cancelled)'],
]

const ACTIVE = new Set(['approved', 'confirmed', 'processing', 'awaiting_stock', 'shipped', 'delivered', 'on_hold'])

export function countsAsSale(status, mode) {
  const value = status || 'pending'
  if (mode === 'delivered') return value === 'delivered'
  if (mode === 'active') return ACTIVE.has(value)
  return value !== 'cancelled' && value !== 'returned'
}

const MISSING = /relation .* does not exist|could not find the table|PGRST205|42P01|column .*(cost_type|commission).* does not exist|42703/i

function tableError(error) {
  if (MISSING.test(error?.message || '') || ['42P01', 'PGRST205', '42703', 'PGRST204'].includes(error?.code)) {
    const err = new Error('SETUP_REQUIRED')
    err.setup = true
    return err
  }
  return new Error(error?.message || 'Request failed.')
}

export async function loadProductCosts() {
  const result = await supabase.from('product_costs').select('product_id, cost_price, cost_type, commission')
  if (result.error) throw tableError(result.error)
  return Object.fromEntries(
    (result.data || []).map((row) => [
      row.product_id,
      {
        type: row.cost_type === 'partner' ? 'partner' : 'own',
        cost: row.cost_price == null ? null : Number(row.cost_price),
        commission: row.commission == null ? null : Number(row.commission),
      },
    ]),
  )
}

// entry: { type: 'own' | 'partner', cost, commission }
export async function saveProductCost(productId, entry) {
  const type = entry.type === 'partner' ? 'partner' : 'own'
  const toNumber = (value) => (value === '' || value == null ? null : Math.max(0, Number(value) || 0))
  const row = {
    product_id: productId,
    cost_type: type,
    cost_price: type === 'own' ? toNumber(entry.cost) : null,
    commission: type === 'partner' ? toNumber(entry.commission) : null,
    updated_at: new Date().toISOString(),
  }
  const result = await supabase.from('product_costs').upsert(row, { onConflict: 'product_id' })
  if (result.error) throw tableError(result.error)
  return { type, cost: row.cost_price, commission: row.commission }
}

// Cost of one unit sold at `price`: own → buying price; partner → price minus our profit.
export function unitCostFor(entry, price) {
  if (!entry) return null
  if (entry.type === 'partner') return entry.commission == null ? null : Math.max(0, price - entry.commission)
  return entry.cost
}

export function hasCost(entry) {
  if (!entry) return false
  return entry.type === 'partner' ? entry.commission != null : entry.cost != null
}

export async function loadExpenses() {
  const result = await supabase.from('shop_expenses').select('*').order('spent_on', { ascending: false }).order('created_at', { ascending: false })
  if (result.error) throw tableError(result.error)
  return (result.data || []).map((row) => ({ ...row, amount: Number(row.amount) || 0 }))
}

export async function addExpense({ spent_on, category, amount, note }) {
  const value = Number(amount)
  if (!Number.isFinite(value) || value <= 0) throw new Error('Enter an amount above 0.')
  if (!spent_on) throw new Error('Pick a date.')
  const result = await supabase
    .from('shop_expenses')
    .insert({ spent_on, category, amount: value, note: String(note || '').trim() || null })
    .select('*')
    .single()
  if (result.error) throw tableError(result.error)
  return { ...result.data, amount: Number(result.data.amount) || 0 }
}

export async function deleteExpense(id) {
  const result = await supabase.from('shop_expenses').delete().eq('id', id)
  if (result.error) throw tableError(result.error)
}

// ---------- Dates (local Dhaka time, yyyy-mm-dd keys) ----------

export function dayKey(value) {
  const date = value instanceof Date ? value : new Date(value)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseDay(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function addDays(key, days) {
  const date = parseDay(key)
  date.setDate(date.getDate() + days)
  return dayKey(date)
}

export function daysBetween(from, to) {
  return Math.round((parseDay(to) - parseDay(from)) / 86400000) + 1
}

export const RANGE_PRESETS = [
  ['7d', '7 days'],
  ['30d', '30 days'],
  ['month', 'This month'],
  ['last_month', 'Last month'],
  ['90d', '90 days'],
  ['all', 'All time'],
]

export function presetRange(preset, earliest) {
  const today = dayKey(new Date())
  const now = new Date()
  if (preset === '7d') return { from: addDays(today, -6), to: today }
  if (preset === '30d') return { from: addDays(today, -29), to: today }
  if (preset === '90d') return { from: addDays(today, -89), to: today }
  if (preset === 'month') return { from: dayKey(new Date(now.getFullYear(), now.getMonth(), 1)), to: today }
  if (preset === 'last_month') {
    return {
      from: dayKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      to: dayKey(new Date(now.getFullYear(), now.getMonth(), 0)),
    }
  }
  return { from: earliest || addDays(today, -29), to: today }
}

export function granularityFor(from, to) {
  const days = daysBetween(from, to)
  if (days <= 31) return 'day'
  if (days <= 140) return 'week'
  return 'month'
}

function bucketKey(key, granularity) {
  if (granularity === 'day') return key
  const date = parseDay(key)
  if (granularity === 'month') return dayKey(new Date(date.getFullYear(), date.getMonth(), 1))
  const offset = (date.getDay() + 6) % 7 // Monday-start weeks
  date.setDate(date.getDate() - offset)
  return dayKey(date)
}

function bucketKeys(from, to, granularity) {
  const keys = []
  let cursor = bucketKey(from, granularity)
  while (cursor <= to) {
    keys.push(cursor)
    const date = parseDay(cursor)
    if (granularity === 'day') date.setDate(date.getDate() + 1)
    else if (granularity === 'week') date.setDate(date.getDate() + 7)
    else date.setMonth(date.getMonth() + 1)
    cursor = dayKey(date)
  }
  return keys
}

export function bucketLabel(key, granularity) {
  const date = parseDay(key)
  if (granularity === 'month') return date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

// ---------- Report ----------

function productIndex(products) {
  const byId = new Map()
  const byName = new Map()
  for (const product of products) {
    byId.set(product.id, product)
    byName.set(String(product.name || '').trim().toLowerCase(), product)
  }
  return { byId, byName }
}

function itemProduct(item, index) {
  if (item.product_id && index.byId.has(item.product_id)) return index.byId.get(item.product_id)
  const name = String(item.product_name || '').trim().toLowerCase()
  return index.byName.get(name) || null
}

function summarize(orders, expenses, costs, index, mode, from, to) {
  const inRange = (key) => key >= from && key <= to
  const sold = orders.filter((order) => inRange(dayKey(order.created_at)) && countsAsSale(order.status, mode))
  const spent = expenses.filter((row) => inRange(row.spent_on)).sort((a, b) => (a.spent_on < b.spent_on ? 1 : -1))

  let productSales = 0
  let delivery = 0
  let cogs = 0
  let units = 0
  let missingCostUnits = 0
  let ownCost = 0
  let partnerPayable = 0
  let partnerUnits = 0
  const perProduct = new Map()

  for (const order of sold) {
    const fee = Number(order.delivery_fee) || 0
    delivery += fee
    productSales += Math.max(0, (Number(order.total) || 0) - fee)
    for (const item of order.items) {
      const qty = Number(item.quantity) || 0
      const product = itemProduct(item, index)
      const entry = product ? costs[product.id] : null
      const price = Number(item.unit_price) || 0
      const unitCost = unitCostFor(entry, price)
      const partner = entry?.type === 'partner'
      units += qty
      if (unitCost == null) missingCostUnits += qty
      cogs += (unitCost || 0) * qty
      if (partner) {
        partnerPayable += (unitCost || 0) * qty
        partnerUnits += qty
      } else {
        ownCost += (unitCost || 0) * qty
      }
      const key = product?.id || `name:${item.product_name}`
      const row = perProduct.get(key) || {
        key,
        name: product?.name || item.product_name || 'Unknown item',
        image: product?.images?.[0] || item.image || '',
        units: 0,
        revenue: 0,
        cost: 0,
        missingCost: false,
        partner,
      }
      row.units += qty
      row.revenue += (Number(item.unit_price) || 0) * qty
      row.cost += (unitCost || 0) * qty
      if (unitCost == null) row.missingCost = true
      perProduct.set(key, row)
    }
  }

  const expenseTotal = spent.reduce((sum, row) => sum + row.amount, 0)
  const byCategory = new Map()
  for (const row of spent) byCategory.set(row.category, (byCategory.get(row.category) || 0) + row.amount)

  const revenue = productSales + delivery
  const grossProfit = productSales - cogs
  const netProfit = revenue - cogs - expenseTotal

  const returned = orders.filter((order) => inRange(dayKey(order.created_at)) && order.status === 'returned')

  return {
    orders: sold,
    orderCount: sold.length,
    units,
    revenue,
    productSales,
    delivery,
    cogs,
    ownCost,
    partnerPayable,
    partnerUnits,
    grossProfit,
    expenseTotal,
    netProfit,
    margin: revenue > 0 ? netProfit / revenue : 0,
    avgOrder: sold.length ? revenue / sold.length : 0,
    missingCostUnits,
    expenses: spent,
    expenseByCategory: [...byCategory.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    products: [...perProduct.values()]
      .map((row) => ({ ...row, profit: row.revenue - row.cost, margin: row.revenue ? (row.revenue - row.cost) / row.revenue : 0 }))
      .sort((a, b) => b.profit - a.profit),
    returnedCount: returned.length,
    returnedValue: returned.reduce((sum, order) => sum + (Number(order.total) || 0), 0),
  }
}

export function buildReport({ orders, expenses, costs, products, mode, from, to }) {
  const index = productIndex(products)
  const current = summarize(orders, expenses, costs, index, mode, from, to)

  const span = daysBetween(from, to)
  const prevTo = addDays(from, -1)
  const prevFrom = addDays(prevTo, -(span - 1))
  const previous = summarize(orders, expenses, costs, index, mode, prevFrom, prevTo)

  const granularity = granularityFor(from, to)
  const keys = bucketKeys(from, to, granularity)
  const buckets = new Map(keys.map((key) => [key, { key, revenue: 0, cogs: 0, expenses: 0, profit: 0, orders: 0 }]))

  for (const order of current.orders) {
    const bucket = buckets.get(bucketKey(dayKey(order.created_at), granularity))
    if (!bucket) continue
    bucket.revenue += Number(order.total) || 0
    bucket.orders += 1
    for (const item of order.items) {
      const product = itemProduct(item, index)
      const unitCost = unitCostFor(product ? costs[product.id] : null, Number(item.unit_price) || 0) || 0
      bucket.cogs += unitCost * (Number(item.quantity) || 0)
    }
  }
  for (const row of current.expenses) {
    const bucket = buckets.get(bucketKey(row.spent_on, granularity))
    if (bucket) bucket.expenses += row.amount
  }
  let running = 0
  const series = keys.map((key) => {
    const bucket = buckets.get(key)
    bucket.profit = bucket.revenue - bucket.cogs - bucket.expenses
    running += bucket.profit
    return { ...bucket, cumulative: running, label: bucketLabel(key, granularity) }
  })

  return { current, previous, previousRange: { from: prevFrom, to: prevTo }, granularity, series }
}

export function change(current, previous) {
  if (!previous) return current ? null : 0
  return (current - previous) / Math.abs(previous)
}
