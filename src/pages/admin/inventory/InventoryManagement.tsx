import { useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Check,
  DollarSign,
  PackageCheck,
  RefreshCw,
  TrendingUp,
  Warehouse,
  X,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { AdminCard, AdminCardBody, AdminCardHeader } from '@/components/admin/AdminCard'
import { AdminStatCard } from '@/components/admin/AdminStatCard'
import {
  AdminTable,
  AdminTableCell,
  AdminTableHead,
  AdminTableHeaderCell,
  AdminTableRow,
} from '@/components/admin/AdminTable'
import { SelectField, TextField } from '@/components/account/Field'
import { Skeleton } from '@/components/account/Skeleton'
import { EmptyState, ErrorState } from '@/components/account/States'
import { Action } from '@/components/ui/Action'
import { InventoryMovementPanel } from '@/features/adminProducts/components/InventoryMovementPanel'
import { stockStatus } from '@/features/adminProducts/inventoryStatus'
import { fetchInventoryAnalytics, fetchStockAlerts } from '@/features/adminDashboard/api'
import { fetchAdminInventory } from '@/features/adminProducts/subresourcesApi'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { toUserMessage } from '@/lib/api/errors'
import { useStoreCurrencyConfig } from '@/features/storeSettings/useStoreCurrency'
import { formatUsdBaseMoney } from '@/lib/money'
import type {
  Inventory,
  InventoryAnalyticsResponse,
  StockAlertFilter,
  StockAlertItem,
  StockAlertsResponse,
} from '@/types/api'

type RangeDays = 7 | 30 | 90

const RANGE_OPTIONS: Array<{ value: RangeDays; label: string }> = [
  { value: 7, label: 'Last 7 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
]

const STATUS_OPTIONS: Array<{ value: StockAlertFilter; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'in', label: 'In stock' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' },
]

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const
type PageSize = (typeof PAGE_SIZE_OPTIONS)[number]

const DONUT_COLORS = {
  inStock: '#6f8f72',
  lowStock: '#d2a85a',
  outOfStock: '#cc7a6f',
}

const MOVEMENT_COLORS = {
  in: '#5f8f7a',
  out: '#d9776c',
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

function formatDateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatUpdatedAt(value: Date | null): string {
  if (!value) return 'Not updated yet'
  return value.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function statusBadge(status: StockAlertItem['status']) {
  if (status === 'IN_STOCK') return { label: 'In stock', variant: 'success' as const }
  if (status === 'LOW_STOCK') return { label: 'Low stock', variant: 'warning' as const }
  return { label: 'Out of stock', variant: 'danger' as const }
}

function ChartEmpty({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 text-center sm:px-6">
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-gray-400">{description}</p>
      </div>
    </div>
  )
}

export default function InventoryManagement() {
  const [rangeDays, setRangeDays] = useState<RangeDays>(30)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StockAlertFilter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<PageSize>(10)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [selectedItem, setSelectedItem] = useState<StockAlertItem | null>(null)
  const { currency, usdToKhrRate } = useStoreCurrencyConfig()

  const summary = useAsyncResource<StockAlertsResponse>(
    async (signal) => {
      const data = await fetchStockAlerts({ page: 1, limit: 10, status: 'all' }, signal)
      setLastUpdatedAt(new Date())
      return data
    },
    [],
  )

  const analytics = useAsyncResource<InventoryAnalyticsResponse>(
    (signal) => fetchInventoryAnalytics(rangeDays, signal),
    [rangeDays],
  )

  const table = useAsyncResource<StockAlertsResponse>(
    (signal) =>
      fetchStockAlerts(
        {
          page,
          limit: pageSize,
          status: statusFilter,
          search: search.trim() || undefined,
        },
        signal,
      ),
    [page, pageSize, statusFilter, search],
  )

  const selectedInventory = useAsyncResource<Inventory | null>(
    (signal) =>
      selectedItem
        ? fetchAdminInventory(selectedItem.productId, selectedItem.variantId, signal)
        : Promise.resolve(null),
    [selectedItem?.productId, selectedItem?.variantId],
  )

  const summaryData = summary.data?.summary
  const kpisReady = summaryData !== undefined && !summary.isLoading

  const distributionData = useMemo(() => {
    if (!summaryData) return []
    return [
      { name: 'In Stock', value: summaryData.inStock, color: DONUT_COLORS.inStock },
      { name: 'Low Stock', value: summaryData.lowStock, color: DONUT_COLORS.lowStock },
      { name: 'Out of Stock', value: summaryData.outOfStock, color: DONUT_COLORS.outOfStock },
    ]
  }, [summaryData])

  const trendData = useMemo(
    () =>
      (analytics.data?.trend ?? []).map((point) => ({
        ...point,
        label: formatDateLabel(point.date),
      })),
    [analytics.data?.trend],
  )

  const topVariantsData = useMemo(
    () =>
      (analytics.data?.topVariants ?? []).map((item) => ({
        ...item,
        label: `${item.productName} (${item.sku})`,
      })),
    [analytics.data?.topVariants],
  )

  const movementTotals = useMemo(() => {
    let inSum = 0
    let outSum = 0
    for (const p of trendData) {
      inSum += Number(p.inQuantity) || 0
      outSum += Number(p.outQuantity) || 0
    }
    return { inSum, outSum }
  }, [trendData])

  const isRefreshing =
    summary.isRefreshing || analytics.isRefreshing || table.isRefreshing || selectedInventory.isRefreshing

  const refreshAll = () => {
    summary.refetch()
    analytics.refetch()
    table.refetch()
    if (selectedItem) selectedInventory.refetch()
  }

  const onSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const onStatusChange = (value: StockAlertFilter) => {
    setStatusFilter(value)
    setPage(1)
  }

  const onPageSizeChange = (value: PageSize) => {
    setPageSize(value)
    setPage(1)
  }

  const tableItems = table.data?.items ?? []
  const pagination = table.data?.pagination

  return (
    <div className="w-full max-w-full space-y-6 overflow-x-hidden pb-6 sm:space-y-8 sm:pb-8">
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Inventory Management"
        description="Monitor stock levels, track inventory movements, and manage product availability."
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
            <p className="text-[12px] text-graphite" aria-live="polite">
              Last updated: {formatUpdatedAt(lastUpdatedAt)}
            </p>
            <Action
              variant="outline"
              size="sm"
              onClick={refreshAll}
              disabled={isRefreshing}
              className="w-full justify-center sm:w-auto"
            >
              <RefreshCw
                size={14}
                className={isRefreshing ? 'animate-spin' : ''}
                aria-hidden
              />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Action>
          </div>
        }
      />

      {summary.error !== undefined ? (
        <ErrorState message={toUserMessage(summary.error)} onRetry={summary.refetch} />
      ) : (
        <section
          aria-label="Inventory KPIs"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5"
        >
          <div role="group" aria-label="Total on hand">
            <AdminStatCard
              label="Total On Hand"
              value={kpisReady ? formatNumber(summaryData.totalOnHand) : undefined}
              loading={!kpisReady}
              hint="Physical stock units"
              icon={Warehouse}
            />
          </div>
          <div role="group" aria-label="Total reserved">
            <AdminStatCard
              label="Total Reserved"
              value={kpisReady ? formatNumber(summaryData.totalReserved) : undefined}
              loading={!kpisReady}
              hint="Committed to orders"
              icon={Boxes}
            />
          </div>
          <div role="group" aria-label="Available stock">
            <AdminStatCard
              label="Available Stock"
              value={kpisReady ? formatNumber(summaryData.totalAvailable) : undefined}
              loading={!kpisReady}
              hint="On hand minus reserved"
              icon={PackageCheck}
            />
          </div>
          <div role="group" aria-label="Stock purchase value">
            <AdminStatCard
              label="Stock Purchase Value"
              value={
                kpisReady
                  ? formatUsdBaseMoney(summaryData.stockPurchaseValueUsd, currency, usdToKhrRate)
                  : undefined
              }
              loading={!kpisReady}
              hint="On hand × unit purchase cost"
              icon={DollarSign}
              emphasis={
                kpisReady && summaryData.missingPurchaseCostCount > 0
              }
            />
          </div>
          <div role="group" aria-label="Potential sales value">
            <AdminStatCard
              label="Potential Sales Value"
              value={
                kpisReady
                  ? formatUsdBaseMoney(summaryData.potentialSalesValueUsd, currency, usdToKhrRate)
                  : undefined
              }
              loading={!kpisReady}
              hint="Available (on hand − reserved) × selling price"
              icon={TrendingUp}
            />
          </div>
        </section>
      )}

      {kpisReady && summaryData.missingPurchaseCostCount > 0 ? (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[12.5px] text-amber-900"
          role="status"
          aria-live="polite"
        >
          <p className="font-medium">Purchase value is partially incomplete.</p>
          <p className="mt-0.5 text-amber-800">
            {formatNumber(summaryData.missingPurchaseCostCount)} inventory variant
            {summaryData.missingPurchaseCostCount === 1 ? '' : 's'} (
            {formatNumber(summaryData.missingPurchaseCostOnHandUnits)} on-hand units) have no
            purchase cost and are excluded from Stock Purchase Value. Set purchase cost on each
            variant to get a complete valuation.
          </p>
        </div>
      ) : null}

      <section aria-label="Inventory analytics" className="grid gap-5 xl:grid-cols-12 xl:gap-6">
        {/* Stock Movement Trend */}
        <AdminCard className="min-w-0 xl:col-span-8">
          <AdminCardHeader
            title="Stock movement trend"
            description="Physical inventory movements recorded over time. Reservation and cancellation events are not counted as stock movements."
            action={
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-gray-200 bg-gray-50 p-1">
                {RANGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRangeDays(option.value)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                      rangeDays === option.value
                        ? 'bg-gray-900 text-white shadow-xs'
                        : 'text-gray-500 hover:bg-white hover:text-gray-900'
                    }`}
                    aria-pressed={rangeDays === option.value}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            }
          />
          <AdminCardBody className="min-w-0">
            {analytics.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading movement trend</span>
                <Skeleton className="h-[300px] w-full rounded-xl sm:h-[340px]" />
              </div>
            ) : analytics.error !== undefined ? (
              <ErrorState message={toUserMessage(analytics.error)} onRetry={analytics.refetch} />
            ) : trendData.length === 0 ? (
              <ChartEmpty
                title="No movement data in this range"
                description="Stock in and stock out movements will appear here once inventory movements are recorded."
              />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div>
                      <span className="block text-[11px] font-medium uppercase tracking-wider text-gray-400">
                        Total Stock In
                      </span>
                      <span
                        className="font-mono text-sm font-bold"
                        style={{ color: MOVEMENT_COLORS.in }}
                      >
                        +{formatNumber(movementTotals.inSum)}
                      </span>
                    </div>
                    <div className="hidden h-7 w-px bg-gray-100 sm:block" />
                    <div>
                      <span className="block text-[11px] font-medium uppercase tracking-wider text-gray-400">
                        Total Stock Out
                      </span>
                      <span
                        className="font-mono text-sm font-bold"
                        style={{ color: MOVEMENT_COLORS.out }}
                      >
                        -{formatNumber(movementTotals.outSum)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-semibold text-gray-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: MOVEMENT_COLORS.in }}
                      />
                      Stock In
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: MOVEMENT_COLORS.out }}
                      />
                      Stock Out
                    </span>
                  </div>
                </div>

                <div className="h-[260px] w-full min-w-0 sm:h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={trendData}
                      margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="invInFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={MOVEMENT_COLORS.in} stopOpacity={0.32} />
                          <stop offset="100%" stopColor={MOVEMENT_COLORS.in} stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="invOutFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={MOVEMENT_COLORS.out} stopOpacity={0.28} />
                          <stop offset="100%" stopColor={MOVEMENT_COLORS.out} stopOpacity={0.02} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        vertical={false}
                        stroke="#E5E7EB"
                        strokeWidth={1}
                        strokeDasharray="3 4"
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#6B7280', fontWeight: 500 }}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={12}
                        minTickGap={24}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#6B7280', fontWeight: 500 }}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                        width={36}
                        tickMargin={8}
                      />
                      <Tooltip
                        cursor={{
                          stroke: '#9CA3AF',
                          strokeWidth: 1,
                          strokeDasharray: '3 3',
                        }}
                        content={<InventoryMovementTooltip />}
                      />
                      <Area
                        type="monotone"
                        dataKey="inQuantity"
                        name="Stock In"
                        stroke={MOVEMENT_COLORS.in}
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        fill="url(#invInFill)"
                        fillOpacity={1}
                        activeDot={{
                          r: 5,
                          strokeWidth: 2.5,
                          stroke: '#fff',
                          fill: MOVEMENT_COLORS.in,
                        }}
                        dot={false}
                        animationDuration={400}
                      />
                      <Area
                        type="monotone"
                        dataKey="outQuantity"
                        name="Stock Out"
                        stroke={MOVEMENT_COLORS.out}
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        fill="url(#invOutFill)"
                        fillOpacity={1}
                        activeDot={{
                          r: 5,
                          strokeWidth: 2.5,
                          stroke: '#fff',
                          fill: MOVEMENT_COLORS.out,
                        }}
                        dot={false}
                        animationDuration={400}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </AdminCardBody>
        </AdminCard>

        {/* Stock Distribution */}
        <AdminCard className="min-w-0 xl:col-span-4">
          <AdminCardHeader
            title="Stock distribution"
            description="Current variant availability across the inventory."
          />
          <AdminCardBody className="min-w-0">
            {summary.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading stock distribution</span>
                <Skeleton className="h-[300px] w-full rounded-xl sm:h-[340px]" />
              </div>
            ) : summary.error !== undefined ? (
              <ErrorState message={toUserMessage(summary.error)} onRetry={summary.refetch} />
            ) : !summaryData || summaryData.total === 0 ? (
              <ChartEmpty
                title="No inventory data"
                description="Stock distribution will appear when variants have inventory rows."
              />
            ) : (
              <div className="flex h-full flex-col">
                <div className="relative mx-auto h-[210px] w-full max-w-[240px] sm:h-[230px] sm:max-w-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={distributionData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={68}
                        outerRadius={92}
                        paddingAngle={3}
                        cornerRadius={6}
                        stroke="none"
                      >
                        {distributionData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          border: '1px solid #F3F4F6',
                          borderRadius: 12,
                          fontSize: 12,
                          boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
                          backgroundColor: 'rgba(255,255,255,0.96)',
                        }}
                        formatter={(value, name) => [
                          formatNumber(Number(Array.isArray(value) ? value[0] : (value ?? 0))),
                          String(name ?? ''),
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Total
                    </p>
                    <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-gray-900">
                      {summaryData.total}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-gray-400">variants</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 sm:space-y-3">
                  {distributionData.map((entry) => {
                    const pct =
                      summaryData.total > 0
                        ? Math.round((entry.value / summaryData.total) * 100)
                        : 0
                    return (
                      <div
                        key={entry.name}
                        className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: entry.color }}
                            />
                            <span className="truncate text-xs font-semibold text-gray-700">
                              {entry.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5 text-xs">
                            <span className="font-mono font-bold text-gray-900">
                              {entry.value}
                            </span>
                            <span className="w-9 text-right font-mono text-gray-400">
                              {pct}%
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200/70">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: entry.color,
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </AdminCardBody>
        </AdminCard>

        {/* Top Stock Movement Variants */}
        <AdminCard className="min-w-0 xl:col-span-12">
          <AdminCardHeader
            title="Top stock movement variants"
            description="Most active variants by recorded stock movement quantity in the selected period."
          />
          <AdminCardBody className="min-w-0">
            {analytics.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading top movement variants</span>
                <Skeleton className="h-[280px] w-full rounded-xl sm:h-[320px]" />
              </div>
            ) : analytics.error !== undefined ? (
              <ErrorState message={toUserMessage(analytics.error)} onRetry={analytics.refetch} />
            ) : topVariantsData.length === 0 ? (
              <ChartEmpty
                title="No movement records"
                description="Top moving variants will appear here when stock movements are recorded."
              />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: MOVEMENT_COLORS.in }}
                    />
                    Stock In
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: MOVEMENT_COLORS.out }}
                    />
                    Stock Out
                  </span>
                </div>

                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/40 p-3 sm:space-y-3 sm:p-4">
                  {topVariantsData.slice(0, 8).map((item, index) => {
                    const total =
                      (Number(item.inQuantity) || 0) + (Number(item.outQuantity) || 0)
                    const maxTotal = Math.max(
                      1,
                      ...topVariantsData.map(
                        (v) =>
                          (Number(v.inQuantity) || 0) + (Number(v.outQuantity) || 0),
                      ),
                    )
                    const inPct = ((Number(item.inQuantity) || 0) / maxTotal) * 100
                    const outPct = ((Number(item.outQuantity) || 0) / maxTotal) * 100

                    return (
                      <div
                        key={`${item.variantId ?? 'unknown'}-${item.sku}-${index}`}
                        className="flex flex-col gap-2 rounded-lg bg-white/85 p-3 sm:flex-row sm:items-center sm:gap-4"
                      >
                        <div className="flex min-w-0 shrink-0 items-center gap-2.5 sm:w-56">
                          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-gray-900 text-[11px] font-bold text-white">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-gray-900">
                              {item.productName}
                            </p>
                            <p className="truncate font-mono text-[10.5px] text-gray-400">
                              {item.sku}
                            </p>
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full transition-all duration-500"
                              style={{
                                width: `${inPct}%`,
                                backgroundColor: MOVEMENT_COLORS.in,
                              }}
                            />
                            <div
                              className="h-full transition-all duration-500"
                              style={{
                                width: `${outPct}%`,
                                backgroundColor: MOVEMENT_COLORS.out,
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-4 font-mono text-xs sm:w-44 sm:justify-end">
                          <span
                            style={{ color: MOVEMENT_COLORS.in }}
                            className="font-bold"
                          >
                            +{formatNumber(Number(item.inQuantity) || 0)}
                          </span>
                          <span
                            style={{ color: MOVEMENT_COLORS.out }}
                            className="font-bold"
                          >
                            -{formatNumber(Number(item.outQuantity) || 0)}
                          </span>
                          <span className="w-14 text-right font-bold text-gray-900">
                            {formatNumber(total)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </AdminCardBody>
        </AdminCard>
      </section>

      {/* Inventory by variant */}
      <AdminCard className="min-w-0">
        <AdminCardHeader
          title="Inventory by variant"
          description="Review stock levels across variants and open a variant to manage movements."
        />
        <AdminCardBody className="min-w-0 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_14rem_10rem] lg:items-end">
            <TextField
              name="inventory-search"
              label="Search"
              placeholder="Search by product name or SKU"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              autoComplete="off"
            />
            <SelectField
              name="inventory-status-filter"
              label="Stock status"
              value={statusFilter}
              onChange={(event) =>
                onStatusChange(event.target.value as StockAlertFilter)
              }
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
            <SelectField
              name="inventory-page-size"
              label="Rows per page"
              value={String(pageSize)}
              onChange={(event) =>
                onPageSizeChange(Number(event.target.value) as PageSize)
              }
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </SelectField>
          </div>

          {table.isLoading ? (
            <div className="space-y-2" role="status" aria-busy="true">
              <span className="sr-only">Loading inventory table</span>
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : table.error !== undefined ? (
            <ErrorState message={toUserMessage(table.error)} onRetry={table.refetch} />
          ) : tableItems.length === 0 ? (
            <EmptyState
              align="left"
              eyebrow="No inventory rows"
              title="No variants match the current filters"
              description="Try a different search term or stock status filter."
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden min-w-0 overflow-x-auto lg:block">
                <AdminTable>
                  <AdminTableHead>
                    <tr>
                      <AdminTableHeaderCell>Product</AdminTableHeaderCell>
                      <AdminTableHeaderCell>SKU</AdminTableHeaderCell>
                      <AdminTableHeaderCell>Color</AdminTableHeaderCell>
                      <AdminTableHeaderCell>Size</AdminTableHeaderCell>
                      <AdminTableHeaderCell align="right">Available</AdminTableHeaderCell>
                      <AdminTableHeaderCell align="right">On Hand</AdminTableHeaderCell>
                      <AdminTableHeaderCell align="right">Reserved</AdminTableHeaderCell>
                      <AdminTableHeaderCell>Status</AdminTableHeaderCell>
                      <AdminTableHeaderCell align="right">Actions</AdminTableHeaderCell>
                    </tr>
                  </AdminTableHead>
                  <tbody>
                    {tableItems.map((item) => {
                      const badge = statusBadge(item.status)
                      const isSelected = selectedItem?.variantId === item.variantId
                      return (
                        <AdminTableRow
                          key={item.variantId}
                          className={isSelected ? 'bg-bone/60' : undefined}
                        >
                          <AdminTableCell>
                            <button
                              type="button"
                              onClick={() => setSelectedItem(item)}
                              className="flex min-w-0 items-center gap-3 text-left"
                              aria-label={`View inventory details for ${item.productName} ${item.sku}`}
                            >
                              {item.productImage ? (
                                <img
                                  src={item.productImage}
                                  alt=""
                                  className="size-10 shrink-0 rounded-md border border-line object-cover bg-paper"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-paper text-graphite">
                                  <PackageCheck size={16} aria-hidden />
                                </div>
                              )}
                              <span className="min-w-0">
                                <span className="block truncate text-[13px] font-medium text-ink">
                                  {item.productName}
                                </span>
                                <span className="block truncate text-[11px] text-graphite">
                                  Variant details
                                </span>
                              </span>
                            </button>
                          </AdminTableCell>
                          <AdminTableCell className="font-mono text-[12px] text-graphite">
                            {item.sku}
                          </AdminTableCell>
                          <AdminTableCell className="text-[12px] text-graphite">
                            {item.color ?? '—'}
                          </AdminTableCell>
                          <AdminTableCell className="text-[12px] text-graphite">
                            {item.size ?? '—'}
                          </AdminTableCell>
                          <AdminTableCell align="right" className="font-mono tabular-nums">
                            {item.available}
                          </AdminTableCell>
                          <AdminTableCell
                            align="right"
                            className="font-mono tabular-nums text-graphite"
                          >
                            {item.quantity}
                          </AdminTableCell>
                          <AdminTableCell
                            align="right"
                            className="font-mono tabular-nums text-graphite"
                          >
                            {item.reservedQuantity}
                          </AdminTableCell>
                          <AdminTableCell>
                            <AdminBadge size="sm" variant={badge.variant}>
                              {badge.label}
                            </AdminBadge>
                          </AdminTableCell>
                          <AdminTableCell align="right">
                            <div className="flex justify-end gap-2">
                              <Action
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedItem(item)}
                              >
                                Manage
                              </Action>
                            </div>
                          </AdminTableCell>
                        </AdminTableRow>
                      )
                    })}
                  </tbody>
                </AdminTable>
              </div>

              {/* Mobile Cards */}
              <ul className="divide-y divide-line-soft rounded-xl border border-line bg-paper-pure lg:hidden">
                {tableItems.map((item) => {
                  const badge = statusBadge(item.status)
                  const isSelected = selectedItem?.variantId === item.variantId
                  return (
                    <li
                      key={item.variantId}
                      className={`p-3.5 ${isSelected ? 'bg-bone/60' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {item.productImage ? (
                            <img
                              src={item.productImage}
                              alt=""
                              className="size-10 shrink-0 rounded-lg border border-line object-cover bg-paper"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-paper text-graphite">
                              <PackageCheck size={16} aria-hidden />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-ink">
                              {item.productName}
                            </p>
                            <p className="truncate font-mono text-[11px] text-graphite">
                              {item.sku}
                            </p>
                          </div>
                        </div>
                        <AdminBadge size="sm" variant={badge.variant}>
                          {badge.label}
                        </AdminBadge>
                      </div>

                      {(item.color || item.size) && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.color && (
                            <span className="rounded-full bg-bone px-2 py-0.5 text-[10.5px] font-medium text-graphite">
                              {item.color}
                            </span>
                          )}
                          {item.size && (
                            <span className="rounded-full bg-bone px-2 py-0.5 text-[10.5px] font-medium text-graphite">
                              Size {item.size}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-canvas/50 p-2.5 text-center">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-graphite/75">
                            Available
                          </p>
                          <p className="mt-0.5 font-mono text-[13px] font-bold text-ink">
                            {item.available}
                          </p>
                        </div>
                        <div className="border-x border-line-soft">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-graphite/75">
                            On hand
                          </p>
                          <p className="mt-0.5 font-mono text-[13px] font-semibold text-graphite">
                            {item.quantity}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-graphite/75">
                            Reserved
                          </p>
                          <p className="mt-0.5 font-mono text-[13px] font-semibold text-graphite">
                            {item.reservedQuantity}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex justify-end">
                        <Action
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedItem(item)}
                          className="w-full justify-center sm:w-auto"
                        >
                          Manage
                        </Action>
                      </div>
                    </li>
                  )
                })}
              </ul>

              {pagination && (
                <div className="flex flex-col gap-3 border-t border-line-soft pt-3 text-[12px] sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-graphite">
                    Page {pagination.page} of {Math.max(1, pagination.totalPages)} ·{' '}
                    {pagination.total} variant{pagination.total === 1 ? '' : 's'}
                  </p>
                  <div className="flex gap-2">
                    <Action
                      size="sm"
                      variant="outline"
                      disabled={pagination.page <= 1 || table.isLoading}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="flex-1 justify-center sm:flex-none"
                    >
                      Previous
                    </Action>
                    <Action
                      size="sm"
                      variant="outline"
                      disabled={
                        pagination.page >= pagination.totalPages || table.isLoading
                      }
                      onClick={() => setPage((p) => p + 1)}
                      className="flex-1 justify-center sm:flex-none"
                    >
                      Next
                    </Action>
                  </div>
                </div>
              )}
            </>
          )}
        </AdminCardBody>
      </AdminCard>

      {/* Inventory details — Selected Product Context + Responsive Movement History */}
      <AdminCard className="min-w-0">
        <AdminCardHeader
          title="Inventory details"
          description={
            selectedItem
              ? 'Stock breakdown and movement history for the selected variant.'
              : 'Select a variant to view stock details and movement history.'
          }
          action={
            selectedItem ? (
              <Action
                to={`/admin/products/${selectedItem.productId}`}
                variant="outline"
                size="sm"
                className="w-full justify-center sm:w-auto"
              >
                Open product
              </Action>
            ) : undefined
          }
        />
        <AdminCardBody className="min-w-0">
          {!selectedItem ? (
            <EmptyState
              align="left"
              eyebrow="No variant selected"
              title="Select a variant from the table"
              description="Choose a variant to view physical, reserved, and available stock, then record stock movements."
            />
          ) : (
            <div className="space-y-4">
              {/* Selected Product Context Banner */}
              <div className="flex flex-col gap-3 rounded-xl border border-ink/15 bg-bone/60 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div className="flex min-w-0 items-center gap-3">
                  {selectedItem.productImage ? (
                    <img
                      src={selectedItem.productImage}
                      alt={selectedItem.productName}
                      className="size-12 shrink-0 rounded-lg border border-line bg-paper-pure object-cover"
                    />
                  ) : (
                    <div className="grid size-12 shrink-0 place-items-center rounded-lg border border-line bg-paper-pure text-graphite">
                      <PackageCheck size={20} aria-hidden />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-paper">
                        <Check size={10} strokeWidth={3} aria-hidden />
                        Selected
                      </span>
                      <AdminBadge
                        size="sm"
                        variant={statusBadge(selectedItem.status).variant}
                      >
                        {statusBadge(selectedItem.status).label}
                      </AdminBadge>
                    </div>

                    <p className="mt-1 truncate text-[14px] font-bold text-ink">
                      {selectedItem.productName}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] text-graphite">
                        {selectedItem.sku}
                      </span>
                      {selectedItem.color && (
                        <span className="rounded-full bg-paper-pure px-2 py-0.5 text-[10.5px] font-medium text-graphite border border-line/70">
                          {selectedItem.color}
                        </span>
                      )}
                      {selectedItem.size && (
                        <span className="rounded-full bg-paper-pure px-2 py-0.5 text-[10.5px] font-medium text-graphite border border-line/70">
                          Size {selectedItem.size}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-paper px-3 text-[12px] font-semibold text-ink transition-colors hover:border-ink sm:w-auto"
                >
                  <X size={14} aria-hidden />
                  Change variant
                </button>
              </div>

              {/* Stock Stats Strip */}
              {selectedInventory.isLoading ? (
                <div className="space-y-3" role="status" aria-busy="true">
                  <span className="sr-only">Loading inventory details</span>
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                </div>
              ) : selectedInventory.error !== undefined ? (
                <ErrorState
                  message={toUserMessage(selectedInventory.error)}
                  onRetry={selectedInventory.refetch}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-graphite sm:gap-3">
                    <span className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-2.5 py-1.5">
                      <ArrowUpFromLine size={13} aria-hidden /> On hand:{' '}
                      <span className="font-mono tabular-nums text-ink">
                        {selectedInventory.data?.quantity ?? 0}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-2.5 py-1.5">
                      <Boxes size={13} aria-hidden /> Reserved:{' '}
                      <span className="font-mono tabular-nums text-ink">
                        {selectedInventory.data?.reservedQuantity ?? 0}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-2.5 py-1.5">
                      <ArrowDownToLine size={13} aria-hidden /> Available:{' '}
                      <span className="font-mono tabular-nums text-ink">
                        {selectedInventory.data?.available ?? 0}
                      </span>
                    </span>
                    {selectedInventory.data ? (
                      <AdminBadge
                        size="sm"
                        variant={stockStatus(selectedInventory.data.available).variant}
                      >
                        {stockStatus(selectedInventory.data.available).label}
                      </AdminBadge>
                    ) : (
                      <AdminBadge size="sm">No stock row</AdminBadge>
                    )}
                  </div>

                  {/* Responsive wrapper around Movement History */}
                  <div className="min-w-0 overflow-x-hidden rounded-xl border border-line/70 bg-paper-pure p-3 sm:p-4">
                    <InventoryMovementPanel
                      key={`${selectedItem.productId}:${selectedItem.variantId}`}
                      productId={selectedItem.productId}
                      variantId={selectedItem.variantId}
                      inventory={selectedInventory.data ?? null}
                      onChanged={() => {
                        selectedInventory.refetch()
                        table.refetch()
                        summary.refetch()
                        analytics.refetch()
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </AdminCardBody>
      </AdminCard>
    </div>
  )
}

/* ---------- Custom Tooltip for Stock Movement ---------- */

function InventoryMovementTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly {
    payload?: {
      date?: string
      label?: string
      inQuantity?: number
      outQuantity?: number
    }
  }[]
}) {
  const datum = payload?.[0]?.payload
  if (!active || !datum) return null

  return (
    <div className="min-w-[190px] rounded-xl border border-gray-100 bg-white/95 p-3.5 shadow-xl backdrop-blur-md">
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
        {datum.date ? formatDateLabel(datum.date) : datum.label}
      </p>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-2 font-medium text-gray-600">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: MOVEMENT_COLORS.in }}
            />
            Stock In
          </span>
          <span className="font-mono font-bold text-gray-900">
            +{formatNumber(Number(datum.inQuantity) || 0)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-2 font-medium text-gray-600">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: MOVEMENT_COLORS.out }}
            />
            Stock Out
          </span>
          <span className="font-mono font-bold text-gray-900">
            -{formatNumber(Number(datum.outQuantity) || 0)}
          </span>
        </div>
      </div>
    </div>
  )
}