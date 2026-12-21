import { apiGetOne } from '@/lib/api/client'
import { API } from '@/lib/api/config'
import type {
  CashierDashboardQuery,
  CashierDashboardResponse,
  CashierSaleDetail,
  CashierSalesQuery,
  CashierSalesResponse,
} from '@/types/api'

export const fetchCashierDashboard = (
  query: CashierDashboardQuery = {},
  signal?: AbortSignal,
): Promise<CashierDashboardResponse> =>
  apiGetOne<CashierDashboardResponse>(API.cashierDashboard, {
    signal,
    query: {
      from: query.from,
      to: query.to,
    },
  })

export const fetchCashierSales = (
  query: CashierSalesQuery = {},
  signal?: AbortSignal,
): Promise<CashierSalesResponse> =>
  apiGetOne<CashierSalesResponse>(API.cashierSales, {
    signal,
    query: {
      page: query.page ? String(query.page) : undefined,
      limit: query.limit ? String(query.limit) : undefined,
      from: query.from || undefined,
      to: query.to || undefined,
      paymentMethod: query.paymentMethod || undefined,
      search: query.search?.trim() ? query.search.trim() : undefined,
    },
  })

export const fetchCashierSaleDetail = (
  orderId: string,
  signal?: AbortSignal,
): Promise<CashierSaleDetail> =>
  apiGetOne<CashierSaleDetail>(`${API.cashierSales}/${orderId}`, { signal })
