import { useState, useCallback, useMemo } from 'react'
import { useFeedback } from '@/context/feedbackContext'
import type { CartItem, PosVariantItem } from '../types'
import { formatMoney } from '@/lib/format'

export interface UsePOSCartReturn {
  cart: CartItem[]
  itemCount: number
  subtotal: number
  formattedSubtotal: string
  addToCart: (variant: PosVariantItem, quantity?: number) => void
  updateQuantity: (variantId: string, delta: number) => void
  removeFromCart: (variantId: string) => void
  clearCart: () => void
  isCartEmpty: boolean
}

export function usePOSCart(): UsePOSCartReturn {
  const { showFeedback } = useFeedback()
  const [cart, setCart] = useState<CartItem[]>([])

  const itemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.variant.price) * item.quantity, 0),
    [cart],
  )
  const formattedSubtotal = useMemo(
    () => formatMoney(subtotal.toFixed(2), 'USD'),
    [subtotal],
  )
  const isCartEmpty = cart.length === 0

  const addToCart = useCallback(
    (variant: PosVariantItem, quantity = 1) => {
      if (variant.available <= 0) {
        showFeedback({
          type: 'error',
          title: 'Out of stock',
          message: `${variant.sku} is unavailable.`,
        })
        return
      }
      const requested = Math.max(1, Math.floor(quantity))
      setCart((previous) => {
        const found = previous.find((item) => item.variant.variantId === variant.variantId)
        const nextQuantity = (found?.quantity ?? 0) + requested
        if (nextQuantity > variant.available) {
          showFeedback({
            type: 'error',
            title: 'Insufficient stock',
            message: `Only ${variant.available} available.`,
          })
          return previous
        }
        if (found) {
          return previous.map((item) =>
            item.variant.variantId === variant.variantId
              ? { ...item, quantity: nextQuantity }
              : item,
          )
        }
        return [...previous, { variant, quantity: requested }]
      })
    },
    [showFeedback],
  )

  const updateQuantity = useCallback(
    (variantId: string, delta: number) => {
      setCart((previous) => {
        const item = previous.find((entry) => entry.variant.variantId === variantId)
        if (!item) return previous
        const nextQuantity = item.quantity + delta
        if (nextQuantity <= 0) {
          return previous.filter((entry) => entry.variant.variantId !== variantId)
        }
        if (nextQuantity > item.variant.available) {
          showFeedback({
            type: 'error',
            title: 'Insufficient stock',
            message: `Only ${item.variant.available} available.`,
          })
          return previous
        }
        return previous.map((entry) =>
          entry.variant.variantId === variantId
            ? { ...entry, quantity: nextQuantity }
            : entry,
        )
      })
    },
    [showFeedback],
  )

  const removeFromCart = useCallback((variantId: string) => {
    setCart((previous) => previous.filter((item) => item.variant.variantId !== variantId))
  }, [])

  const clearCart = useCallback(() => {
    setCart([])
  }, [])

  return {
    cart,
    itemCount,
    subtotal,
    formattedSubtotal,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    isCartEmpty,
  }
}
