/**
 * POS types used by the feature's hooks and components.
 *
 * The API contract itself lives in `@/types/api` so backend and frontend share
 * one source of truth. Only the cart shape is a client-side concern.
 */
import type { PosPaymentProvider, PosVariantItem } from '@/types/api'

export type {
  CreatePosSaleRequest,
  PosPaymentMethod,
  PosPaymentProvider,
  PosProduct,
  PosSaleCurrency,
  PosSaleReceipt,
  PosVariantItem,
  PosVariantOption,
  PosVariantQuery,
  PosVariantsPagination,
  PosVariantsResponse,
} from '@/types/api'

/** Cart item stored in the POS cart. */
export interface CartItem {
  variant: PosVariantItem
  quantity: number
}

/** Optional confirmation details supplied by the cashier at checkout. */
export interface PosPaymentConfirmation {
  cashReceived?: number
  paymentProvider?: PosPaymentProvider
  paymentConfirmed?: boolean
  paymentReference?: string
  confirmedAmount?: string
  confirmedCurrency?: string
}
