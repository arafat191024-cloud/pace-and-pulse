import { hexColor } from './inventory'

// Shared form shape for the admin product editor.
export const SIZE_OPTIONS = {
  shoes: ['40', '41', '42', '43', '44', '45'],
  combos: ['40', '41', '42', '43', '44', '45', 'Standard', 'Free Size'],
  watches: ['Standard', 'Free Size'],
}

export const emptyForm = () => ({
  id: null,
  name: '',
  category: 'shoes',
  base_price: '',
  discount_price: '',
  description: '',
  is_featured: false,
  is_best_seller: false,
  imageUrls: '',
  colors: [{ name: 'Cloud White', hex: '#E7E7E7' }],
  variants: [{ size: '40', color: 'Cloud White', stock_quantity: 5 }],
})

export function formFromProduct(product) {
  const colors = product.colors.length
    ? product.colors.map((color) => ({ name: color.name, hex: hexColor(color.hex) }))
    : [{ name: 'Cloud White', hex: '#E7E7E7' }]
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    base_price: String(product.compareAt || product.price || ''),
    discount_price: product.compareAt ? String(product.price) : '',
    description: product.description || '',
    is_featured: Boolean(product.featured),
    is_best_seller: Boolean(product.bestSeller),
    imageUrls: (product.images || []).join('\n'),
    colors,
    variants: product.variants.length
      ? product.variants.map((variant) => ({
          size: variant.size,
          color: variant.color,
          stock_quantity: variant.stock_quantity,
        }))
      : [{ size: product.category === 'watches' ? 'Standard' : '40', color: colors[0].name, stock_quantity: 0 }],
  }
}

export function cloneForm(product) {
  return { ...formFromProduct(product), id: null, name: `${product.name} Copy` }
}
