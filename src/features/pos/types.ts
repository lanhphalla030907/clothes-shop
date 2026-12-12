/**
 * POS types used by the feature's hooks and components.
 *
 * The API contract itself lives in `@/types/api` so backend and frontend share
 * one source of truth. Only the cart shape is a client-side concern.
 */
import type { PosVariantItem } from '@/types/api'

export type {
  CreatePosSaleRequest,
  PosPaymentMethod,
  PosProduct,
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
