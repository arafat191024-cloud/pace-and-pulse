import { fallbackProducts } from '../data/fallbackProducts'
import { supabase } from './supabase'

const SIZE_ORDER = ['40', '41', '42', '43', '44', '45', 'Standard', 'Free Size']

export function categoryOf(value) {
  const raw = String(value || '').toLowerCase()
  if (raw.includes('combo')) return 'combos'
  if (raw.includes('watch')) return 'watches'
  if (raw.includes('shoe') || raw.includes('footwear') || raw.includes('sneaker')) return 'shoes'
  if (['shoes', 'watches', 'combos'].includes(raw)) return raw
  return 'shoes'
}

function asList(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : [value]
    } catch {
      return [value]
    }
  }
  return []
}

export function normalizeProduct(row) {
  const variantRows = row.product_variants || row.variants || []
  const variants = variantRows.map((variant) => ({
    id: variant.id,
    size: String(variant.size ?? variant.variant_size ?? 'Standard'),
    color: variant.color || variant.color_name || variant.strap || 'Default',
    hex: variant.color_hex || variant.hex || '#d4d4d4',
    stock_quantity: Number(variant.stock_quantity ?? variant.stock ?? 0),
  }))

  const colors = asList(row.colors)
    .map((color) => {
      if (typeof color === 'string') return { name: color, hex: '#d4d4d4' }
      return {
        name: color.name || color.color || 'Default',
        hex: color.hex || '#d4d4d4',
        image: color.image || color.image_url || null,
        hover: color.hover || color.hover_image || null,
      }
    })
    .filter((color) => color.name)

  if (!colors.length) {
    const seen = new Set()
    variantRows.forEach((variant) => {
      const name = variant.color || variant.color_name || variant.strap || 'Default'
      if (seen.has(name)) return
      seen.add(name)
      colors.push({ name, hex: variant.color_hex || variant.hex || '#d4d4d4' })
    })
  }

  const images = [
    ...asList(row.images),
    ...asList(row.image_urls),
    ...asList(row.gallery),
    row.image_url,
    row.image,
  ].filter(Boolean)

  const base = row.base_price == null ? null : Number(row.base_price)
  const discount = row.discount_price == null ? null : Number(row.discount_price)
  const legacy = row.price == null && row.sale_price == null ? null : Number(row.price ?? row.sale_price)
  let price = legacy ?? 0
  let compareAt = row.compare_at_price ? Number(row.compare_at_price) : null
  if (base != null && discount != null && discount < base) {
    price = discount
    compareAt = base
  } else if (legacy == null && base != null) {
    price = discount != null && discount < base ? discount : base
    compareAt = discount != null && discount < base ? base : compareAt
  } else if (legacy == null && discount != null) {
    price = discount
  }

  return {
    id: row.id,
    slug: row.slug || String(row.name || row.title || 'product').toLowerCase().replace(/\s+/g, '-'),
    name: row.name || row.title || 'Untitled',
    category: categoryOf(row.category),
    style: row.style || null,
    price,
    compareAt,
    featured: row.is_featured === true,
    bestSeller: row.is_best_seller === true,
    createdAt: row.created_at || null,
    badge: row.is_best_seller === true ? 'Best Seller' : row.is_featured === true ? 'Featured' : null,
    description: row.description || '',
    images,
    colors,
    variants,
  }
}

export function imagesFor(product, colorName) {
  const color = product?.colors?.find((item) => item.name === colorName)
  const gallery = product?.images || []
  const primary = color?.image || gallery[0]
  const hover = color?.hover || gallery.find((src) => src && src !== primary) || gallery[0]
  const extras = gallery.filter((src) => src && src !== primary && src !== hover)
  return [primary, hover, ...extras].filter(Boolean)
}

export function sizesFor(product, colorName) {
  if (!product) return []
  const relevant = product.variants.filter((variant) => !colorName || variant.color === colorName)
  const sizes = [...new Set(relevant.map((variant) => variant.size))]
  sizes.sort((a, b) => {
    const ai = SIZE_ORDER.indexOf(a)
    const bi = SIZE_ORDER.indexOf(b)
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
  })
  if (sizes.length) return sizes
  return product.category === 'watches' ? ['Standard'] : [...SIZE_ORDER.slice(0, 5)]
}

export function stockFor(product, size, colorName) {
  if (!product) return 0
  const match = product.variants.find(
    (variant) => variant.size === size && (!colorName || variant.color === colorName),
  )
  return match ? Number(match.stock_quantity) || 0 : 0
}

export async function loadCatalog() {
  if (!supabase) {
    return { products: fallbackProducts, source: 'fallback', error: '' }
  }

  try {
    const products = await fetchProducts()
    if (!products.length) {
      return { products: fallbackProducts, source: 'fallback', error: '' }
    }
    return { products: products.map(normalizeProduct), source: 'supabase', error: '' }
  } catch (error) {
    return {
      products: fallbackProducts,
      source: 'fallback',
      error: error.message || 'Could not read products.',
    }
  }
}

async function fetchProducts() {
  const embedded = await supabase.from('products').select('*, product_variants(*)')
  if (!embedded.error) return embedded.data || []

  const plain = await supabase.from('products').select('*')
  if (plain.error) throw plain.error

  const variants = await supabase.from('product_variants').select('*')
  const rows = plain.data || []
  if (variants.error) return rows

  return rows.map((product) => ({
    ...product,
    product_variants: (variants.data || []).filter((variant) => variant.product_id === product.id),
  }))
}

// Units sold per product (last N days), from a public RPC that exposes no order details.
// Returns null when the function is not installed yet, so callers can fall back.
export async function loadBestSellerCounts(days = 30) {
  if (!supabase) return null
  try {
    const result = await supabase.rpc('best_seller_counts', { p_days: days })
    if (result.error) return null
    return Object.fromEntries((result.data || []).map((row) => [row.product_id, Number(row.units) || 0]))
  } catch {
    return null
  }
}

export const NEW_DAYS = 14

export function isNewProduct(product, now = Date.now()) {
  if (!product?.createdAt) return false
  const age = now - new Date(product.createdAt).getTime()
  return Number.isFinite(age) && age >= 0 && age <= NEW_DAYS * 86400000
}
