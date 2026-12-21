import type { ISODateTime, MoneyString, UUID, VariantOption } from './common'
import type { AdministrativeLocationPath } from './administrativeLocations'

export const CHECKOUT_PAYMENT_METHOD = {
  ABA_PAYWAY: 'ABA_PAYWAY',
  COD: 'COD',
} as const

export type CheckoutPaymentMethod =
  (typeof CHECKOUT_PAYMENT_METHOD)[keyof typeof CHECKOUT_PAYMENT_METHOD]

/** Currencies a new checkout may request. USD is the catalogue base. */
export const CHECKOUT_CURRENCY = {
  USD: 'USD',
  KHR: 'KHR',
} as const

export type CheckoutCurrency = (typeof CHECKOUT_CURRENCY)[keyof typeof CHECKOUT_CURRENCY]

export interface CreateCheckoutQuoteRequest {
  addressId: UUID
  shippingProviderId: UUID
  paymentMethod: CheckoutPaymentMethod
  /**
   * Transaction currency. Omitted means USD on the server. Clients never send
   * an exchange rate; KHR quotes are priced from the stored admin rate.
   */
  currency?: CheckoutCurrency
  couponCode?: string
  /** Optional delivery instructions (max 500 chars). */
  customerNote?: string
}

export interface AppliedPromotion {
  id: UUID
  code: string | null
  name: string
  kind: 'COUPON' | 'AUTOMATIC'
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING'
  discountAmount: MoneyString
}

export interface CheckoutQuoteItem {
  variantId: UUID
  productName: string
  sku: string
  variantOptions: VariantOption[]
  unitPrice: MoneyString
  quantity: number
  lineTotal: MoneyString
}

export interface CheckoutQuote {
  quoteId: UUID
  paymentMethod: CheckoutPaymentMethod
  addressId: UUID
  shippingProvider: {
    id: UUID
    code: string
    name: string
    fee: MoneyString
  }
  administrativeLocationPath: AdministrativeLocationPath | null
  items: CheckoutQuoteItem[]
  subtotal: MoneyString
  shippingFee: MoneyString
  discountAmount: MoneyString
  totalAmount: MoneyString
  couponCode: string | null
  appliedCoupon: AppliedPromotion | null
  appliedAutomaticPromotion: AppliedPromotion | null
  appliedPromotions: AppliedPromotion[]
  currency: string
  /** Permanent catalogue base. Present on quotes created after multi-currency checkout. */
  baseCurrency?: string
  /** Exact rate locked into this quote, or null for a USD quote. */
  fxRateUsdToKhr?: string | null
  fxRateCapturedAt?: ISODateTime | null
  fxRateSource?: string
  subtotalUsd?: MoneyString
  shippingFeeUsd?: MoneyString
  discountAmountUsd?: MoneyString
  totalAmountUsd?: MoneyString
  expiresAt: ISODateTime
  customerNote?: string | null
}

export interface CheckoutRequest {
  quoteId: UUID
  idempotencyKey: UUID
}
