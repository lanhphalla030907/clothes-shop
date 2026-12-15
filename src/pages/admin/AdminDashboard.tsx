import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminCard, AdminCardHeader } from '@/components/admin/AdminCard'
import { EmptyState, ErrorState } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import {
  fetchFinanceCollectedRevenue,
  fetchFinanceOverview,
  fetchFinanceRevenueTrend,
} from '@/features/finance/api'
import { fetchAdminCustomerStats } from '@/features/adminCustomers/api'
import {
  useAdminBestSellers,
  useAdminProducts,
} from '@/features/adminProducts/useAdminProducts'
import { fetchOrderStatusCounts, fetchRecentOrders } from '@/features/adminDashboard/api'
import { fetchStockAlerts } from '@/features/adminDashboard/api'
import { BestSellersPanel } from '@/features/adminDashboard/components/BestSellersPanel'
import { InventorySummary } from '@/features/adminDashboard/components/InventorySummary'
import { KpiGrid } from '@/features/adminDashboard/components/KpiGrid'
import { OrderStatusOverview } from '@/features/adminDashboard/components/OrderStatusOverview'
import { PaymentBreakdownDonut } from '@/features/adminDashboard/components/PaymentBreakdownDonut'
import { PeriodSelector } from '@/features/adminDashboard/components/PeriodSelector'
import { QuickActions } from '@/features/adminDashboard/components/QuickActions'
import { RecentOrdersPanel } from '@/features/adminDashboard/components/RecentOrdersPanel'
import { SalesOrdersTrendChart } from '@/features/adminDashboard/components/SalesOrdersTrendChart'
import { useDashboardFilters } from '@/features/adminDashboard/hooks/useDashboardFilters'
import {
  formatReportingRange,
  granularityForRange,
  toReportingEndTimestamp,
  toReportingStartTimestamp,
} from '@/features/adminDashboard/reporting'
import { toUserMessage } from '@/lib/api/errors'
import type { StockAlertsResponse } from '@/types/api'

export default function AdminDashboard() {
  const filters = useDashboardFilters()
  const granularity = granularityForRange(filters.range)
  const createdFrom = toReportingStartTimestamp(filters.range.from)
  const createdTo = toReportingEndTimestamp(filters.range.to)

  const finance = useAsyncResource(
    (signal) =>
      fetchFinanceOverview(
        {
          from: filters.range.from,
          to: filters.range.to,
          basis: 'delivered',
        },
        signal,
      ),
    [filters.range.from, filters.range.to],
  )

  const collected = useAsyncResource(
    (signal) =>
      fetchFinanceCollectedRevenue(
        {
          from: filters.range.from,
          to: filters.range.to,
        },
        signal,
      ),
    [filters.range.from, filters.range.to],
  )

  const trend = useAsyncResource(
    (signal) =>
      fetchFinanceRevenueTrend(
        {
          from: filters.range.from,
          to: filters.range.to,
          basis: 'delivered',
          granularity,
        },
        signal,
      ),
    [filters.range.from, filters.range.to, granularity],
  )

  const orderCounts = useAsyncResource(
    (signal) => fetchOrderStatusCounts({ createdFrom, createdTo }, signal),
    [createdFrom, createdTo],
  )

  const recentOrders = useAsyncResource(
    (signal) => fetchRecentOrders(7, signal),
    [],
  )

  const customers = useAsyncResource(
    (signal) => fetchAdminCustomerStats(signal),
    [],
  )

  const products = useAdminProducts({})
  const bestSellers = useAdminBestSellers(6)

  const stock = useAsyncResource<StockAlertsResponse>(
    (signal) => fetchStockAlerts({ page: 1, limit: 10, status: 'alerts' }, signal),
    [],
  )

  const cashRows = finance.data?.cashByCurrency ?? []
  const collectedRows = collected.data?.byCurrency ?? []
  const trendSeries = trend.data?.series ?? []
  const availableCurrencies = Array.from(
    new Set([
      ...collectedRows.map((row) => row.currency),
      ...cashRows.map((row) => row.currency),
      ...trendSeries.map((series) => series.currency),
    ]),
  ).sort((a, b) => {
    if (a === 'USD') return -1
    if (b === 'USD') return 1
    return a.localeCompare(b)
  })

  const activeCurrency =
    filters.currency && availableCurrencies.includes(filters.currency)
      ? filters.currency
      : availableCurrencies[0]

  const activeSeries =
    trendSeries.find((series) => series.currency === activeCurrency) ??
    trendSeries[0]

  const chartCurrency = activeSeries?.currency ?? activeCurrency

  const kpiError =
    finance.error ?? orderCounts.error ?? customers.error ?? products.error

  const retryKpis = () => {
    if (finance.error !== undefined) finance.refetch()
    if (orderCounts.error !== undefined) orderCounts.refetch()
    if (customers.error !== undefined) customers.refetch()
    if (products.error !== undefined) products.refetch()
  }

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Store"
        title="Store Overview"
        description="Your store performance at a glance. Monitor sales, orders, payments, customers, and operations."
        action={
          <Action to="/admin/products/overview" variant="outline" size="sm">
            Product dashboard
          </Action>
        }
      />

      <PeriodSelector
        preset={filters.preset}
        range={filters.range}
        isRefreshing={
          finance.isRefreshing ||
          collected.isRefreshing ||
          trend.isRefreshing ||
          orderCounts.isRefreshing
        }
        onPreset={filters.applyPreset}
        onCustom={filters.applyCustom}
      />

      {kpiError !== undefined && (
        <ErrorState message={toUserMessage(kpiError)} onRetry={retryKpis} />
      )}

      <KpiGrid
        overview={finance.data?.byCurrency}
        cash={finance.data?.cashByCurrency}
        orderCounts={orderCounts.data}
        customerStats={customers.data}
        productCount={products.data?.length}
        financeLoading={finance.isLoading}
        ordersLoading={orderCounts.isLoading}
        customersLoading={customers.isLoading}
        productsLoading={products.isLoading}
      />

      {/* Sales Trend + Best Sellers (Left) | Payment Breakdown (Right) */}
      <div className="grid gap-6 xl:grid-cols-3 items-start">
        <div className="xl:col-span-2 space-y-6 min-w-0">
          <AdminCard>
            <AdminCardHeader
              title="Sales & orders trend"
              description={`Net revenue and order count for ${formatReportingRange(filters.range)}.`}
              action={
                availableCurrencies.length > 1 ? (
                  <div
                    className="flex flex-wrap gap-1.5"
                    role="group"
                    aria-label="Trend currency"
                  >
                    {availableCurrencies.map((currency) => (
                      <button
                        key={currency}
                        type="button"
                        aria-pressed={currency === chartCurrency}
                        onClick={() => filters.setCurrency(currency)}
                        className={`min-h-8 rounded-lg border px-2.5 font-mono text-[11.5px] font-semibold transition-colors ${
                          currency === chartCurrency
                            ? 'border-ink bg-ink text-paper'
                            : 'border-line bg-paper-pure text-ink hover:border-ink'
                        }`}
                      >
                        {currency}
                      </button>
                    ))}
                  </div>
                ) : undefined
              }
            />
            <div className="p-5 sm:p-6">
              {trend.isLoading ? (
                <div className="space-y-3" role="status" aria-busy="true">
                  <span className="sr-only">Loading sales and orders trend</span>
                  <Skeleton className="h-48 w-full rounded-lg" />
                  <Skeleton className="h-48 w-full rounded-lg" />
                </div>
              ) : trend.error !== undefined ? (
                <ErrorState
                  message={toUserMessage(trend.error)}
                  onRetry={trend.refetch}
                />
              ) : activeSeries === undefined ||
                activeSeries.buckets.length === 0 ? (
                <EmptyState
                  align="left"
                  eyebrow="No trend"
                  title="No sales in this reporting window"
                  description="Choose a wider period, or wait for the first delivered order in this range."
                />
              ) : (
                <SalesOrdersTrendChart
                  buckets={activeSeries.buckets}
                  currency={activeSeries.currency}
                  granularity={trend.data!.granularity}
                  range={trend.data!.range}
                  timezone={trend.data!.timezone}
                />
              )}
            </div>
          </AdminCard>

          <AdminCard>
            <AdminCardHeader
              title="Best-selling products"
              description="All-time units sold and revenue."
              action={
                <Link
                  to="/admin/products/overview"
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-graphite transition-colors hover:text-ink"
                >
                  <span>Products</span>
                  <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden />
                </Link>
              }
            />
            {bestSellers.error !== undefined ? (
              <div className="p-5">
                <ErrorState
                  message={toUserMessage(bestSellers.error)}
                  onRetry={bestSellers.refetch}
                />
              </div>
            ) : (
              <BestSellersPanel
                items={bestSellers.data}
                isLoading={bestSellers.isLoading}
              />
            )}
          </AdminCard>
        </div>

        <AdminCard className="xl:self-start">
          <AdminCardHeader
            title="Payment collection breakdown"
            description="Money collected by the online shop and the physical store POS."
          />
          <div className="p-5 sm:p-6">
            {collected.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading payment collection</span>
                <Skeleton className="h-36 w-36 self-center rounded-full" />
                <Skeleton className="h-12 w-full rounded-md" />
              </div>
            ) : collected.error !== undefined ? (
              <ErrorState
                message={toUserMessage(collected.error)}
                onRetry={collected.refetch}
              />
            ) : (
              <PaymentBreakdownDonut
                rows={collectedRows}
                currency={activeCurrency}
                onCurrencyChange={filters.setCurrency}
              />
            )}
          </div>
        </AdminCard>
      </div>

      <AdminCard>
        <AdminCardHeader
          title="Order status overview"
          description="Orders created in the selected period. Click a status to review those orders."
          action={
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-graphite transition-colors hover:text-ink"
            >
              <span>All orders</span>
              <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden />
            </Link>
          }
        />
        <div className="p-5 sm:p-6">
          {orderCounts.error !== undefined ? (
            <ErrorState
              message={toUserMessage(orderCounts.error)}
              onRetry={orderCounts.refetch}
            />
          ) : (
            <OrderStatusOverview
              counts={orderCounts.data}
              isLoading={orderCounts.isLoading}
            />
          )}
        </div>
      </AdminCard>

      <div className="grid gap-6 xl:grid-cols-3">
        <AdminCard className="xl:col-span-3">
          <AdminCardHeader
            title="Recent orders"
            description="The latest orders across every status."
            action={
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-graphite transition-colors hover:text-ink"
              >
                <span>View all orders</span>
                <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden />
              </Link>
            }
          />
          {recentOrders.error !== undefined ? (
            <div className="p-5 sm:p-6">
              <ErrorState
                message={toUserMessage(recentOrders.error)}
                onRetry={recentOrders.refetch}
              />
            </div>
          ) : (
            <RecentOrdersPanel
              orders={recentOrders.data?.items}
              isLoading={recentOrders.isLoading}
            />
          )}
        </AdminCard>

        {/* <AdminCard>
          <AdminCardHeader
            title="Inventory stock"
            description="Variants that need attention, based on available stock."
            action={
              <Link
                to="/admin/products/overview"
                className="inline-flex min-h-9 items-center rounded-lg border border-line bg-paper px-3.5 text-[13px] font-medium text-ink transition-colors hover:border-ink"
              >
                View Inventory
              </Link>
            }
          />
          <div className="p-5 sm:p-6">
            {stock.error !== undefined ? (
              <ErrorState message={toUserMessage(stock.error)} onRetry={stock.refetch} />
            ) : (
              <>
                <InventorySummary summary={stock.data?.summary} loading={stock.isLoading} />
                {stock.data !== undefined &&
                  stock.data.summary.lowStock + stock.data.summary.outOfStock > 0 && (
                    <div className="mt-6">
                      <h2 className="text-[12px] font-semibold tracking-wider text-graphite uppercase">
                        Urgent alerts
                      </h2>
                      <ul className="mt-2 space-y-2">
                        {stock.data.items.slice(0, 3).map((item) => (
                          <li
                            key={item.variantId}
                            className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-line bg-bone"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-medium text-ink truncate">
                                {item.productName}
                              </p>
                              <p className="mt-0.5 text-[11px] text-graphite font-mono">
                                {item.sku}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[12px] tabular-nums text-ink">
                                {item.available}
                              </span>
                              <AdminBadge
                                variant={
                                  item.status === 'IN_STOCK'
                                    ? 'success'
                                    : item.status === 'LOW_STOCK'
                                      ? 'warning'
                                      : 'danger'
                                }
                              >
                                {item.status === 'IN_STOCK'
                                  ? 'In stock'
                                  : item.status === 'LOW_STOCK'
                                    ? 'Low stock'
                                    : 'Out of stock'}
                              </AdminBadge>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[11px] text-ash">
                        Available = stock on hand − reserved for unpaid checkouts.
                      </p>
                    </div>
                  )}
              </>
            )}
          </div>
        </AdminCard> */}
      </div>

      <AdminCard>
        <AdminCardHeader
          title="Quick actions"
          description="Jump straight to an existing admin workspace."
        />
        <QuickActions />
      </AdminCard>
    </div>
  )
}