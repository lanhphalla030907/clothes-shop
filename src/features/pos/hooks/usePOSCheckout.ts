import { useState, useCallback } from 'react'
import { createPosSale } from '../api'
import { useFeedback } from '@/context/feedbackContext'
import type { CartItem, PosPaymentMethod, PosSaleReceipt } from '../types'
import { formatMoney } from '@/lib/format'

export interface UsePOSCheckoutReturn {
  isSubmitting: boolean
  lastReceipt: PosSaleReceipt | null
  paymentOpen: boolean
  successOpen: boolean
  clearOpen: boolean
  idempotencyKey: string
  setPaymentOpen: (open: boolean) => void
  setSuccessOpen: (open: boolean) => void
  setClearOpen: (open: boolean) => void
  handlePayment: (method: PosPaymentMethod, cashReceived?: number) => Promise<void>
  handleNewSale: () => void
  confirmClearCart: () => void
}

export function usePOSCheckout(
  cart: CartItem[],
  clearCart: () => void,
  refreshCatalogue: () => void,
): UsePOSCheckoutReturn {
  const { showFeedback } = useFeedback()
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [lastReceipt, setLastReceipt] = useState<PosSaleReceipt | null>(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)

  const handlePayment = useCallback(
    async (method: PosPaymentMethod, cashReceived?: number) => {
      if (cart.length === 0) return

      setIsSubmitting(true)
      setPaymentOpen(false)
      try {
        const receipt = await createPosSale({
          items: cart.map((item) => ({
            variantId: item.variant.variantId,
            quantity: item.quantity,
          })),
          paymentMethod: method,
          idempotencyKey,
          note:
            cashReceived !== undefined
              ? `Cash received: ${formatMoney(cashReceived.toFixed(2), 'USD')}`
              : undefined,
        })
        setLastReceipt(receipt)
        setSuccessOpen(true)
        // Stock has changed; reload the catalogue so the next sale starts from
        // the server's current availability.
        refreshCatalogue()
        // A completed sale must never reuse its idempotency key.
        setIdempotencyKey(crypto.randomUUID())
      } catch (err: unknown) {
        showFeedback({
          type: 'error',
          title: 'Sale failed',
          message: err instanceof Error ? err.message : 'Please try again.',
        })
      } finally {
        setIsSubmitting(false)
      }
    },
    [cart, idempotencyKey, refreshCatalogue, showFeedback],
  )

  const handleNewSale = useCallback(() => {
    clearCart()
    setLastReceipt(null)
    setSuccessOpen(false)
  }, [clearCart])

  const confirmClearCart = useCallback(() => {
    clearCart()
  }, [clearCart])

  return {
    isSubmitting,
    lastReceipt,
    paymentOpen,
    successOpen,
    clearOpen,
    idempotencyKey,
    setPaymentOpen,
    setSuccessOpen,
    setClearOpen,
    handlePayment,
    handleNewSale,
    confirmClearCart,
  }
}
