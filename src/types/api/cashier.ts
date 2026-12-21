import type { ISODateTime, MoneyString, UUID, VariantOption } from './common'
import type { PosPaymentMethod } from './pos'

export interface CashierCurrencyTotals {
  currency: string
  totalAmount: MoneyString
  transactionCount: number
  itemCount: number
}

export interface CashierMethodTotals {
  currency: string
  method: PosPaymentMethod
  count: number
  amount: MoneyString
}

export interface CashierDailySale {
  date: string
  currency: string
  totalAmount: MoneyString
  transactionCount: number
}

export interface CashierSaleRow {
  orderId: UUID
  orderNumber: string
  transactionId: string
  dateTime: ISODateTime
  paymentMethod: PosPaymentMethod | string
  currency: string
  totalAmount: MoneyString
  itemCount: number
  status: string
}

export interface CashierDashboardResponse {
  timezone: string
  from: string
  to: string
  today: {
    date: string
    currencies: CashierCurrencyTotals[]
    methods: CashierMethodTotals[]
  }
  dailySales: CashierDailySale[]
  paymentMethods: CashierMethodTotals[]
  recentTransactions: CashierSaleRow[]
}

export interface CashierSaleDetailItem {
  productName: string
  sku: string
  options: VariantOption[]
  quantity: number
  unitPrice: MoneyString
  lineTotal: MoneyString
}

export interface CashierSaleDetail extends CashierSaleRow {
  subtotal: MoneyString
  discountAmount: MoneyString
  shippingFee: MoneyString
  provider: string
  providerReference: string | null
  paidAt: ISODateTime | null
  items: CashierSaleDetailItem[]
}

export interface CashierPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface CashierSalesResponse {
  items: CashierSaleRow[]
  pagination: CashierPagination
}

export interface CashierDashboardQuery {
  from?: string
  to?: string
}

export interface CashierSalesQuery {
  page?: number
  limit?: number
  from?: string
  to?: string
  paymentMethod?: PosPaymentMethod | ''
  search?: string
}
