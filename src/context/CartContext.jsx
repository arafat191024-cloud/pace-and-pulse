import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)
const STORAGE_KEY = 'pace-pulse-cart'
const PROMO_KEY = 'pace-pulse-promo'

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readPromo() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PROMO_KEY) || 'null')
    if (!parsed || typeof parsed !== 'object' || !parsed.code) return null
    return parsed
  } catch {
    return null
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart)
  const [open, setOpen] = useState(false)
  const [promo, setPromoState] = useState(readPromo)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  useEffect(() => {
    if (promo) localStorage.setItem(PROMO_KEY, JSON.stringify(promo))
    else localStorage.removeItem(PROMO_KEY)
  }, [promo])

  const value = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0)
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)

    return {
      items,
      open,
      count,
      subtotal,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
      addItem(line) {
        const key = `${line.productId}|${line.size}|${line.color}`
        setItems((current) => {
          const existing = current.find((item) => item.key === key)
          if (!existing) return [...current, { ...line, key }]
          return current.map((item) =>
            item.key === key
              ? {
                  ...item,
                  maxStock: line.maxStock,
                  quantity: Math.min(line.maxStock, item.quantity + line.quantity),
                }
              : item,
          )
        })
      },
      setQty(key, quantity) {
        setItems((current) =>
          current.flatMap((item) => {
            if (item.key !== key) return [item]
            if (quantity <= 0) return []
            return [{ ...item, quantity: Math.min(item.maxStock || 10, quantity) }]
          }),
        )
      },
      remove(key) {
        setItems((current) => current.filter((item) => item.key !== key))
      },
      clear() {
        setItems([])
      },
      promo,
      setPromo(next) {
        setPromoState(next)
      },
      clearPromo() {
        setPromoState(null)
      },
    }
  }, [items, open, promo])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
