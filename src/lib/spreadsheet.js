import * as XLSX from 'xlsx'

export const TEMPLATE_COLUMNS = [
  'title',
  'category',
  'base_price',
  'discount_price',
  'description',
  'sizes',
  'color_name',
  'color_hex',
  'stock_quantity',
  'image_url_1',
  'image_url_2',
]

const SAMPLE = [
  {
    title: 'Aero Knit Runner',
    category: 'shoes',
    base_price: 6990,
    discount_price: 5590,
    description: 'Lightweight knit runner for everyday miles.',
    sizes: '40,41,42,43',
    color_name: 'Cloud White',
    color_hex: '#F4F4F4',
    stock_quantity: 8,
    image_url_1: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
    image_url_2: '',
  },
  {
    title: 'Aero Knit Runner',
    category: 'shoes',
    base_price: 6990,
    discount_price: 5590,
    description: '',
    sizes: '40,41,42,43',
    color_name: 'Carbon',
    color_hex: '#1A1A1A',
    stock_quantity: 4,
    image_url_1: '',
    image_url_2: '',
  },
  {
    title: 'Meridian Chronograph',
    category: 'watches',
    base_price: 9990,
    discount_price: 7990,
    description: 'Steel chronograph with a quiet case.',
    sizes: 'Standard',
    color_name: 'Silver',
    color_hex: '#C0C0C0',
    stock_quantity: 6,
    image_url_1: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
    image_url_2: '',
  },
]

export function downloadTemplate() {
  const sheet = XLSX.utils.json_to_sheet(SAMPLE, { header: TEMPLATE_COLUMNS })
  sheet['!cols'] = TEMPLATE_COLUMNS.map((key) => ({ wch: Math.max(key.length + 2, 16) }))
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Products')
  XLSX.writeFile(book, 'pace-pulse-products.xlsx')
}

function cell(row, ...names) {
  for (const name of names) {
    const key = Object.keys(row).find((item) => item.trim().toLowerCase() === name)
    if (key != null && String(row[key]).trim() !== '') return row[key]
  }
  return ''
}

function categoryOfCell(value) {
  const raw = String(value || '').trim().toLowerCase()
  if (['shoes', 'watches', 'combos'].includes(raw)) return raw
  if (raw.includes('watch')) return 'watches'
  if (raw.includes('combo')) return 'combos'
  if (raw.includes('shoe') || raw.includes('footwear')) return 'shoes'
  return ''
}

export function parseProductRows(buffer) {
  const book = XLSX.read(buffer, { type: 'array' })
  const sheet = book.Sheets[book.SheetNames[0]]
  if (!sheet) throw new Error('The file has no sheet.')
  const table = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false })
  if (!table.length) throw new Error('The file has no product rows.')

  const errors = []
  const rows = []
  table.forEach((source, index) => {
    const line = index + 2
    const title = String(cell(source, 'title', 'name')).trim()
    const blank = TEMPLATE_COLUMNS.every((key) => String(cell(source, key)).trim() === '')
    if (!title) {
      if (!blank) errors.push(`Row ${line}: title is required.`)
      return
    }
    const category = categoryOfCell(cell(source, 'category'))
    if (!category) errors.push(`Row ${line}: category must be shoes, watches, or combos.`)
    const base = Number(String(cell(source, 'base_price', 'price')).replace(/,/g, ''))
    if (!Number.isFinite(base) || base <= 0) errors.push(`Row ${line}: base_price must be greater than 0.`)
    const discountRaw = String(cell(source, 'discount_price')).replace(/,/g, '').trim()
    const discount = discountRaw === '' ? null : Number(discountRaw)
    if (discount != null && (!Number.isFinite(discount) || discount < 0)) {
      errors.push(`Row ${line}: discount_price is not a number.`)
    } else if (discount != null && Number.isFinite(base) && discount >= base) {
      errors.push(`Row ${line}: discount_price must be lower than base_price.`)
    }
    const sizes = String(cell(source, 'sizes', 'size') || '')
      .split(/[,|/]/)
      .map((item) => item.trim())
      .filter(Boolean)
    if (!sizes.length) errors.push(`Row ${line}: sizes are required, for example 40,41,42.`)
    const stock = Number(String(cell(source, 'stock_quantity', 'stock')).replace(/,/g, ''))
    if (!Number.isFinite(stock) || stock < 0) errors.push(`Row ${line}: stock_quantity must be 0 or more.`)
    rows.push({
      title,
      category: category || 'shoes',
      base_price: base,
      discount_price: discount,
      description: String(cell(source, 'description') || '').trim(),
      sizes,
      color_name: String(cell(source, 'color_name', 'color') || 'Default').trim() || 'Default',
      color_hex: String(cell(source, 'color_hex', 'hex') || '#111111').trim() || '#111111',
      stock_quantity: Number.isFinite(stock) ? stock : 0,
      images: [cell(source, 'image_url_1'), cell(source, 'image_url_2')].map((item) => String(item || '').trim()).filter(Boolean),
    })
  })

  if (errors.length) throw new Error(errors.join('\n'))
  if (!rows.length) throw new Error('The file has no product rows.')
  return rows
}

export async function readProductSheet(file) {
  return parseProductRows(await file.arrayBuffer())
}
