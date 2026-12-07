import { DELIVERY_FEES, FREE_DELIVERY_AT } from './format'
import { friendlyError, supabase } from './supabase'

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`

export const FALLBACK_SETTINGS = {
  threshold_enabled: true,
  threshold_title: 'Free Delivery',
  threshold_amount: FREE_DELIVERY_AT,
}

export const FALLBACK_BANNERS = [
  {
    id: 'banner-step',
    title: 'Elevate every step',
    subtitle: 'The new footwear edit, ready for Dhaka.',
    image_url: img('photo-1542291026-7eec264c27ff'),
    href: '/shop/shoes',
    cta: 'shopFootwear',
  },
  {
    id: 'banner-time',
    title: 'Live on time',
    subtitle: 'Steel chronographs with a quiet case.',
    image_url: img('photo-1523275335684-37898b6baf30'),
    href: '/shop/watches',
    cta: 'exploreWatches',
  },
  {
    id: 'banner-set',
    title: 'Step in style',
    subtitle: 'Shoe and watch sets, packed as one delivery.',
    image_url: img('photo-1524805444758-089113d48a6d'),
    href: '/shop/combos',
    cta: 'comboSets',
  },
]

export const FALLBACK_PROMOS = [
  { code: 'PULSE10', discount_type: 'percentage', discount_value: 10, min_order_amount: 2000, expires_at: null, is_active: true },
  { code: 'STEP500', discount_type: 'fixed', discount_value: 500, min_order_amount: 4000, expires_at: null, is_active: true },
]

export function quoteOrder(items, zone, options = {}) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0)
  const settings = normalizeSettings(options.threshold)
  const promoOff = discountFor(subtotal, options.promo)
  const net = Math.max(0, subtotal - promoOff)
  const zoneFee = DELIVERY_FEES[zone] ?? DELIVERY_FEES.inside_dhaka
  const unlocked = settings.threshold_enabled && subtotal >= settings.threshold_amount
  const fee = unlocked ? 0 : zoneFee
  return {
    subtotal,
    promoOff,
    fee,
    total: net + fee,
    unlocked,
    remaining: Math.max(0, settings.threshold_amount - subtotal),
    threshold: settings,
  }
}

export function normalizeSettings(row) {
  if (!row) return { ...FALLBACK_SETTINGS }
  const enabled = row.threshold_enabled !== false && row.threshold_enabled !== 'false' && row.threshold_enabled !== 0
  const amount = Number(row.threshold_amount)
  return {
    threshold_enabled: enabled,
    threshold_title: row.threshold_title || FALLBACK_SETTINGS.threshold_title,
    threshold_amount: Number.isFinite(amount) && amount > 0 ? amount : FALLBACK_SETTINGS.threshold_amount,
  }
}

export function discountFor(subtotal, promo) {
  if (!promo || promo.is_active === false) return 0
  const min = Number(promo.min_order_amount || 0)
  if (subtotal < min) return 0
  const type = String(promo.discount_type || '').toLowerCase()
  const value = Number(promo.discount_value || 0)
  if (!Number.isFinite(value) || value <= 0) return 0
  if (type.includes('percent')) return Math.min(subtotal, Math.round((subtotal * value) / 100))
  return Math.min(subtotal, value)
}

export async function loadBanners() {
  if (!supabase) return FALLBACK_BANNERS
  const result = await supabase
    .from('offer_banners')
    .select('id,title,subtitle,image_url,link_url,is_active,sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (result.error || !result.data?.length) return FALLBACK_BANNERS
  return result.data.map((banner) => ({
    ...banner,
    href: banner.link_url || banner.href || banner.link || null,
    cta: null,
  }))
}

export async function loadActivePromos() {
  const live = (rows) =>
    (rows || []).filter((promo) => {
      if (promo.is_active === false) return false
      if (promo.expires_at && new Date(promo.expires_at).getTime() < Date.now()) return false
      return Boolean(promo.code)
    })

  if (!supabase) return live(FALLBACK_PROMOS)
  const result = await supabase
    .from('promo_codes')
    .select('code,discount_type,discount_value,min_order_amount,expires_at,is_active')
    .eq('is_active', true)
  if (result.error) return live(FALLBACK_PROMOS)
  return live(result.data)
}

export async function loadSettings() {
  if (!supabase) return FALLBACK_SETTINGS
  const result = await supabase
    .from('store_settings')
    .select('threshold_enabled,threshold_title,threshold_amount')
    .limit(1)
    .maybeSingle()
  if (result.error || !result.data) return FALLBACK_SETTINGS
  return normalizeSettings(result.data)
}

export async function lookupPromo(code) {
  const normalized = String(code || '').trim().toUpperCase()
  if (!normalized) return { error: 'promoMissing' }

  let row = null
  let usedFallback = false
  if (supabase) {
    const result = await supabase
      .from('promo_codes')
      .select('code,discount_type,discount_value,min_order_amount,expires_at,is_active')
      .eq('code', normalized)
      .maybeSingle()
    if (!result.error && result.data) row = result.data
    else if (result.error) {
      usedFallback = true
      row = FALLBACK_PROMOS.find((promo) => promo.code === normalized) || null
    }
  } else {
    usedFallback = true
    row = FALLBACK_PROMOS.find((promo) => promo.code === normalized) || null
  }

  if (!row) return { error: usedFallback ? 'promoMissing' : 'promoMissing' }
  if (row.is_active === false) return { error: 'promoInvalid' }
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return { error: 'promoExpired' }
  return { promo: { ...row, code: String(row.code || normalized).toUpperCase() } }
}

export function promoErrorMessage(error, friendly) {
  if (!error) return ''
  if (typeof error === 'string' && error.startsWith('promo')) return error
  return friendly || friendlyError(error)
}
