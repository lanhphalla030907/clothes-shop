import type { UUID, MoneyString, ISODateTime, VariantOption } from './common'

/**
 * POS variant search query parameters.
 */
export interface PosVariantQuery {
  query?: string
  categoryId?: string
  page?: number
  limit?: number
  groupBy?: 'variant' | 'product'
}

/** One "Color = Black" / "Size = M" pair, as stored on the variant. */
export interface PosVariantOption {
  optionName: string
  optionValue: string
}

/** One selectable variant in the POS catalogue. */
export interface PosVariantItem {
  productId: UUID
  productName: string
  productSlug: string
  productImage: string | null
  productStatus: string
  productIsActive: boolean

  variantId: UUID
  sku: string
  options: PosVariantOption[]
  optionLabels: string[]
  variantIsActive: boolean

  price: MoneyString
  quantity: number
  reservedQuantity: number
  available: number
}

/** A product with its variants grouped together for the POS catalogue. */
export interface PosProduct {
  productId: UUID
  productName: string
  productSlug: string
  productImage: string | null
  productStatus: string
  productIsActive: boolean

  /** All variants of this product. */
  variants: PosVariantItem[]

  /** Minimum price across all variants. */
  minPrice: MoneyString

  /** Maximum price across all variants. */
  maxPrice: MoneyString

  /** Number of variants for this product. */
  variantCount: number

  /** Total available stock across all variants. */
  totalAvailable: number

  /** All unique option names used by this product's variants (e.g., ["Color", "Size"]). */
  optionNames: string[]

  /** Unique option values per option name, for the variant selector. */
  optionValues: Record<string, string[]>
}

/** Pagination metadata for the POS catalogue. */
export interface PosVariantsPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

/** One page of POS-eligible variants plus the total matching the same search. */
export interface PosVariantsResponse {
  items: PosVariantItem[]
  pagination: PosVariantsPagination
}

/**
 * Payment methods supported by POS.
 *
 * `CARD_TERMINAL` is the existing persisted card method and stays the stored
 * value. `QR_CODE` is a manual ABA Merchant QR payment: LOMOR shows
 * instructions and records the cashier's verification, but neither generates
 * the QR nor calls an ABA API.
 */
export type PosPaymentMethod = 'CASH' | 'CARD_TERMINAL' | 'QR_CODE'

/** Provider for a manual ABA Merchant QR payment. */
export type PosPaymentProvider = 'ABA'

/** Supported POS sale transaction currencies. */
export type PosSaleCurrency = 'USD' | 'KHR'

/** Request body for creating a POS sale. */
export interface CreatePosSaleRequest {
  items: Array<{
    variantId: UUID
    quantity: number
  }>
  paymentMethod: PosPaymentMethod
  /** Required for QR_CODE and must be `ABA`; omitted for cash/card. */
  paymentProvider?: PosPaymentProvider
  /** The cashier's explicit ABA Merchant verification, required for QR_CODE. */
  paymentConfirmed?: boolean
  /** The ABA Merchant transaction reference, if one is visible. */
  paymentReference?: string
  /** The exact amount the cashier verified; validated server-side. */
  confirmedAmount?: string
  /** The currency the cashier verified; validated server-side. */
  confirmedCurrency?: string
  /** Transaction/display currency for this sale. Backend is authoritative. */
  currency?: PosSaleCurrency
  idempotencyKey: string
  note?: string
}

/** Receipt returned after a successful POS sale. */
export interface PosSaleReceipt {
  orderId: UUID
  orderNumber: string
  status: string
  paymentMethod: PosPaymentMethod
  paymentStatus: string
  currency: string
  subtotal: MoneyString
  shippingFee: MoneyString
  discountAmount: MoneyString
  totalAmount: MoneyString
  itemCount: number
  lineCount: number
  createdAt: ISODateTime
  cashier: {
    id: UUID
    name: string
    email: string
  }
  items: Array<{
    variantId: UUID
    productName: string
    sku: string
    options: VariantOption[]
    quantity: number
    unitPrice: MoneyString
    lineTotal: MoneyString
  }>
  payment: {
    id: UUID
    provider: string
    method: PosPaymentMethod
    status: string
    amount: MoneyString
    currency: string
    transactionId: string
    /** The ABA Merchant reference the cashier entered, when supplied. */
    providerReference: string | null
    paidAt: ISODateTime | null
  }
}