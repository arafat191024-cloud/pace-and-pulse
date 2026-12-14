import { normalizeProduct } from './catalog'
import { isUuid, slugify } from './format'
import { toUploadFile } from './images'
import { friendlyError, supabase } from './supabase'

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.')
}

export function hexColor(value) {
  const raw = String(value || '').trim()
  const withHash = raw.startsWith('#') ? raw : `#${raw}`
  return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash : '#111111'
}

export async function setProductImages(id, images) {
  requireClient()
  const result = await supabase.from('products').update({ images }).eq('id', id)
  if (result.error) throw new Error(friendlyError(result.error))
}

export async function uploadImageFiles(files, folder) {
  requireClient()
  const uploaded = []
  for (const file of files) {
    const prepared = await toUploadFile(file, folder === 'banners' ? 'banner' : 'product')
    const path = `${folder}/${crypto.randomUUID?.() || Date.now()}.${prepared.ext}`
    const result = await supabase.storage.from('product-images').upload(path, prepared.blob, {
      contentType: prepared.type,
      upsert: false,
    })
    if (result.error) throw new Error(friendlyError(result.error))
    uploaded.push(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl)
  }
  return uploaded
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

async function findVariant(line) {
  const info = readVariantInfo(line.variant_info)
  const namedId = line.productId || line.product_id || info.product_id
  const size = String(line.size || info.size || '')
  const color = String(line.color || line.color_name || info.color || '').toLowerCase()
  let productId = isUuid(namedId) ? namedId : null
  if (!productId) {
    const name = String(line.name || line.product_name || '').trim()
    if (!name) return null
    const products = await supabase.from('products').select('id, title').eq('title', name)
    if (products.error) throw new Error(friendlyError(products.error))
    productId = products.data?.[0]?.id || null
  }
  if (!productId) return null
  const variants = await supabase.from('product_variants').select('id, stock_quantity, size, color_name').eq('product_id', productId)
  if (variants.error) throw new Error(friendlyError(variants.error))
  return (
    (variants.data || []).find(
      (variant) => String(variant.size) === size && String(variant.color_name || '').toLowerCase() === color,
    ) || null
  )
}

export async function ensureStock(lines) {
  requireClient()
  for (const line of lines || []) {
    const variant = await findVariant(line)
    const need = Number(line.quantity || 1)
    const have = variant ? Number(variant.stock_quantity || 0) : 0
    const label = `${line.name || line.product_name || 'Item'} / ${line.size || 'size'}`.replace(/\s+\/\s+$/, '')
    if (!variant || have < need) {
      throw new Error(`${label} has ${have} in stock. Reduce the quantity before ordering.`)
    }
  }
}

export async function adjustStockLines(lines, delta) {
  requireClient()
  if (!delta || !lines?.length) return
  const applied = []
  try {
    for (const line of lines) {
      const variant = await findVariant(line)
      if (!variant) continue
      const previous = Number(variant.stock_quantity || 0)
      const next = previous + delta * Number(line.quantity || 1)
      if (next < 0) {
        throw new Error(`${line.name || line.product_name || 'Item'} / ${line.size || 'size'} would drop below zero.`)
      }
      const result = await supabase.from('product_variants').update({ stock_quantity: next }).eq('id', variant.id)
      if (result.error) throw new Error(friendlyError(result.error))
      applied.push({ id: variant.id, previous })
    }
  } catch (error) {
    for (const change of applied) {
      await supabase.from('product_variants').update({ stock_quantity: change.previous }).eq('id', change.id)
    }
    throw error
  }
}

export async function deleteProduct(id) {
  requireClient()
  const variants = await supabase.from('product_variants').delete().eq('product_id', id)
  if (variants.error) throw new Error(friendlyError(variants.error))
  const product = await supabase.from('products').delete().eq('id', id)
  if (product.error) {
    const message = product.error.message || ''
    if (product.error.code === '23503' || /foreign key|violates/i.test(message)) {
      throw new Error('This product is still linked to another record, so it could not be deleted.')
    }
    throw new Error(friendlyError(product.error))
  }
}

export async function setVariantStock(id, stock) {
  requireClient()
  const quantity = Math.max(0, Math.round(Number(stock) || 0))
  const result = await supabase.from('product_variants').update({ stock_quantity: quantity }).eq('id', id)
  if (result.error) throw new Error(friendlyError(result.error))
}

export async function loadInventory() {
  requireClient()
  const result = await supabase.from('products').select('*, product_variants(*)').order('created_at', { ascending: false })
  if (result.error) throw new Error(friendlyError(result.error))
  return (result.data || []).map(normalizeProduct)
}

function priceFields(baseInput, discountInput) {
  const base = Number(baseInput)
  if (!Number.isFinite(base) || base <= 0) throw new Error('Regular price is required.')
  const blank = discountInput === '' || discountInput == null
  const discount = blank ? null : Number(discountInput)
  if (!blank && (!Number.isFinite(discount) || discount < 0)) throw new Error('Discount price is not a number.')
  if (discount != null && discount >= base) throw new Error('Discount price must be lower than the regular price.')
  return { base_price: base, discount_price: discount }
}

export async function saveProduct({ form, files }) {
  requireClient()
  const title = form.name.trim()
  if (!title) throw new Error('Name is required.')
  const prices = priceFields(form.base_price, form.discount_price)
  if (!form.variants.length || form.variants.some((variant) => !variant.size || !variant.color || variant.stock_quantity === '')) {
    throw new Error('Each variant needs a size, color, and stock quantity.')
  }
  const pasted = String(form.imageUrls || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const uploaded = files.length ? await uploadImageFiles(files, slugify(title)) : []
  const images = [...uploaded, ...pasted]
  if (!images.length) throw new Error('Add image URLs or upload at least one photo.')

  const payload = {
    title,
    slug: slugify(title),
    category: form.category,
    description: form.description.trim(),
    images,
    ...prices,
    is_featured: Boolean(form.is_featured),
    is_best_seller: Boolean(form.is_best_seller),
  }

  let id = form.id
  if (id) {
    const updated = await supabase.from('products').update(payload).eq('id', id).select('id').single()
    if (updated.error) throw new Error(friendlyError(updated.error))
  } else {
    const inserted = await supabase.from('products').insert(payload).select('id').single()
    if (inserted.error) throw new Error(friendlyError(inserted.error))
    id = inserted.data.id
  }

  const cleared = await supabase.from('product_variants').delete().eq('product_id', id)
  if (cleared.error) throw new Error(friendlyError(cleared.error))
  const variants = form.variants.map((variant) => ({
    product_id: id,
    size: String(variant.size),
    color_name: variant.color,
    color_hex: hexColor(form.colors.find((color) => color.name === variant.color)?.hex),
    stock_quantity: Number(variant.stock_quantity) || 0,
  }))
  const variantResult = await supabase.from('product_variants').insert(variants)
  if (variantResult.error) throw new Error(friendlyError(variantResult.error))
  return title
}

function groupRows(rows) {
  const map = new Map()
  rows.forEach((row) => {
    const slug = slugify(row.title)
    const current = map.get(slug) || {
      title: row.title,
      slug,
      category: row.category,
      base_price: row.base_price,
      discount_price: row.discount_price,
      description: '',
      images: [],
      variants: [],
    }
    current.category = row.category
    current.base_price = row.base_price
    current.discount_price = row.discount_price
    if (row.description) current.description = row.description
    row.images.forEach((url) => {
      if (!current.images.includes(url)) current.images.push(url)
    })
    row.sizes.forEach((size) => {
      const key = `${size}|${row.color_name.toLowerCase()}`
      const existing = current.variants.find((item) => `${item.size}|${item.color_name.toLowerCase()}` === key)
      const next = {
        size: String(size),
        color_name: row.color_name,
        color_hex: hexColor(row.color_hex),
        stock_quantity: row.stock_quantity,
      }
      if (existing) Object.assign(existing, next)
      else current.variants.push(next)
    })
    map.set(slug, current)
  })
  return [...map.values()]
}

function productPayload(product, images, description) {
  return {
    title: product.title,
    slug: product.slug,
    category: product.category,
    description: description || '',
    images: images || [],
    base_price: product.base_price,
    discount_price: product.discount_price,
  }
}

async function insertVariants(productId, variants) {
  if (!variants.length) return
  const result = await supabase.from('product_variants').insert(
    variants.map((variant) => ({
      product_id: productId,
      size: variant.size,
      color_name: variant.color_name,
      color_hex: variant.color_hex,
      stock_quantity: variant.stock_quantity,
    })),
  )
  if (result.error) throw new Error(friendlyError(result.error))
}

async function insertProduct(product) {
  const inserted = await supabase
    .from('products')
    .insert({ ...productPayload(product, product.images, product.description), is_featured: false, is_best_seller: false })
    .select('id, slug, title, images, description')
    .single()
  if (inserted.error) throw new Error(`${product.title}: ${friendlyError(inserted.error)}`)
  await insertVariants(inserted.data.id, product.variants)
  return inserted.data
}

async function updateMatched(match, product) {
  const updated = await supabase
    .from('products')
    .update(productPayload(product, product.images.length ? product.images : match.images || [], product.description || match.description || ''))
    .eq('id', match.id)
  if (updated.error) throw new Error(`${product.title}: ${friendlyError(updated.error)}`)

  const current = await supabase.from('product_variants').select('id, size, color_name').eq('product_id', match.id)
  if (current.error) throw new Error(friendlyError(current.error))
  const fresh = []
  for (const variant of product.variants) {
    const found = (current.data || []).find(
      (item) =>
        String(item.size) === String(variant.size) &&
        String(item.color_name || '').toLowerCase() === variant.color_name.toLowerCase(),
    )
    if (!found) {
      fresh.push(variant)
      continue
    }
    const result = await supabase
      .from('product_variants')
      .update({
        size: variant.size,
        color_name: variant.color_name,
        color_hex: variant.color_hex,
        stock_quantity: variant.stock_quantity,
      })
      .eq('id', found.id)
    if (result.error) throw new Error(`${product.title}: ${friendlyError(result.error)}`)
  }
  await insertVariants(match.id, fresh)
}

export async function importProducts(rows, mode) {
  requireClient()
  const grouped = groupRows(rows)
  if (!grouped.length) throw new Error('The file has no product rows.')

  if (mode === 'replace') {
    const variants = await supabase.from('product_variants').delete().not('id', 'is', null)
    if (variants.error) throw new Error(friendlyError(variants.error))
    const products = await supabase.from('products').delete().not('id', 'is', null)
    if (products.error) throw new Error(friendlyError(products.error))
    for (const product of grouped) await insertProduct(product)
    return { added: grouped.length, updated: 0 }
  }

  const existing = await supabase.from('products').select('id, slug, title, images, description')
  if (existing.error) throw new Error(friendlyError(existing.error))
  const catalog = existing.data || []
  let added = 0
  let updated = 0
  for (const product of grouped) {
    const match = catalog.find(
      (row) => row.slug === product.slug || String(row.title || '').trim().toLowerCase() === product.title.toLowerCase(),
    )
    if (!match) {
      catalog.push(await insertProduct(product))
      added += 1
      continue
    }
    await updateMatched(match, product)
    updated += 1
  }
  return { added, updated }
}
