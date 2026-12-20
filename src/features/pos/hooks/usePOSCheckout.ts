import { useState, useCallback } from 'react'
import { createPosSale } from '../api'
import { useFeedback } from '@/context/feedbackContext'
import type {
  CartItem,
  PosPaymentConfirmation,
  PosPaymentMethod,
  PosSaleCurrency,
  PosSaleReceipt,
} from '../types'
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
  handlePayment: (
    method: PosPaymentMethod,
    confirmation?: PosPaymentConfirmation,
  ) => Promise<void>
  handleNewSale: () => void
  confirmClearCart: () => void
}

export function usePOSCheckout(
  cart: CartItem[],
  clearCart: () => void,
  refreshCatalogue: () => void,
  currency: PosSaleCurrency,
): UsePOSCheckoutReturn {
  const { showFeedback } = useFeedback()
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [lastReceipt, setLastReceipt] = useState<PosSaleReceipt | null>(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)

  const handlePayment = useCallback(
    async (method: PosPaymentMethod, confirmation?: PosPaymentConfirmation) => {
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
          currency,
          idempotencyKey,
          ...(confirmation?.paymentProvider === undefined
            ? {}
            : { paymentProvider: confirmation.paymentProvider }),
          ...(confirmation?.paymentConfirmed === undefined
            ? {}
            : { paymentConfirmed: confirmation.paymentConfirmed }),
          ...(confirmation?.paymentReference === undefined
            ? {}
            : { paymentReference: confirmation.paymentReference }),
          ...(confirmation?.confirmedAmount === undefined
            ? {}
            : { confirmedAmount: confirmation.confirmedAmount }),
          ...(confirmation?.confirmedCurrency === undefined
            ? {}
            : { confirmedCurrency: confirmation.confirmedCurrency }),
          note:
            confirmation?.cashReceived !== undefined
              ? `Cash received: ${formatMoney(
                  currency === 'KHR'
                    ? String(Math.round(confirmation.cashReceived))
                    : confirmation.cashReceived.toFixed(2),
                  currency,
                )}`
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
    [cart, currency, idempotencyKey, refreshCatalogue, showFeedback],
  )

  const handleNewSale = useCallback(() => {
    clearCart()
    setLastReceipt(null)
    setSuccessOpen(false)
  }, [clearCart])

  const confirmClearCart = useCallback(() => {
    clearCart()
    setIdempotencyKey(crypto.randomUUID())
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
