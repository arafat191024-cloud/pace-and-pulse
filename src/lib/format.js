export const FREE_DELIVERY_AT = 3500

export const DELIVERY_FEES = {
  inside_dhaka: 80,
  outside_dhaka: 130,
}

export function formatBdt(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '৳0'
  return `৳${Math.round(amount).toLocaleString('en-US')}`
}

export function deliveryFee(subtotal, zone) {
  if (subtotal >= FREE_DELIVERY_AT) return 0
  return DELIVERY_FEES[zone] ?? DELIVERY_FEES.inside_dhaka
}

export function zoneLabel(zone) {
  return zone === 'outside_dhaka' ? 'Outside Dhaka' : 'Inside Dhaka'
}

export function savingsAmount(product) {
  const price = Number(product?.price)
  const compare = Number(product?.compareAt)
  if (!compare || compare <= price) return 0
  return Math.round(compare - price)
}

export function discountPercent(product) {
  const price = Number(product?.price)
  const compare = Number(product?.compareAt)
  if (!compare || compare <= price) return 0
  return Math.round((1 - price / compare) * 100)
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || ''),
  )
}

export const fieldClass =
  'w-full border border-neutral-200 bg-white px-3 py-3 text-sm text-ink outline-none transition focus:border-ink'

export const labelClass =
  'mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500'
