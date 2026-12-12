import { useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  PackageCheck,
  PackageMinus,
  PackageX,
  RefreshCw,
  Warehouse,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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
    <div className="flex h-[280px] items-center justify-center border border-dashed border-line bg-paper px-6 text-center">
      <div>
        <p className="text-[13px] font-medium text-ink">{title}</p>
        <p className="mt-1 text-[12px] leading-relaxed text-graphite">{description}</p>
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

  const selectedLabel = selectedItem
    ? `${selectedItem.productName} · ${selectedItem.sku}`
    : 'Select a variant from the table to view stock details and movement history.'

  const tableItems = table.data?.items ?? []
  const pagination = table.data?.pagination

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Inventory Management"
        description="Monitor stock levels, track inventory movements, and manage product availability."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[12px] text-graphite" aria-live="polite">
              Last updated: {formatUpdatedAt(lastUpdatedAt)}
            </p>
            <Action variant="outline" size="sm" onClick={refreshAll} disabled={isRefreshing}>
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} aria-hidden />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Action>
          </div>
        }
      />

      {summary.error !== undefined ? (
        <ErrorState message={toUserMessage(summary.error)} onRetry={summary.refetch} />
      ) : (
        <section aria-label="Inventory KPIs" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-5">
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
          <div role="group" aria-label="Low stock variants">
            <AdminStatCard
              label="Low Stock"
              value={kpisReady ? summaryData.lowStock : undefined}
              loading={!kpisReady}
              hint="1 to 10 available"
              icon={PackageMinus}
              emphasis={kpisReady && summaryData.lowStock > 0}
            />
          </div>
          <div role="group" aria-label="Out of stock variants">
            <AdminStatCard
              label="Out of Stock"
              value={kpisReady ? summaryData.outOfStock : undefined}
              loading={!kpisReady}
              hint="0 available"
              icon={PackageX}
              emphasis={kpisReady && summaryData.outOfStock > 0}
            />
          </div>
        </section>
      )}

      <section aria-label="Inventory analytics" className="grid gap-6 xl:grid-cols-12">
        <AdminCard className="xl:col-span-8">
          <AdminCardHeader
            title="Stock movement trend"
            description="Physical inventory movements recorded over time. Reservation and cancellation events are not counted as stock movements."
            action={
              <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper p-1">
                {RANGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRangeDays(option.value)}
                    className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-all ${
                      rangeDays === option.value
                        ? 'bg-ink text-paper shadow-sm'
                        : 'text-graphite hover:bg-bone hover:text-ink'
                    }`}
                    aria-pressed={rangeDays === option.value}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            }
          />
          <AdminCardBody>
            {analytics.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading movement trend</span>
                <Skeleton className="h-[340px] w-full rounded-xl" />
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
                <div className="flex flex-wrap items-center gap-4 text-[12px] text-graphite">
                  <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#5f8f7a]" aria-hidden />Stock In</span>
                  <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#d9776c]" aria-hidden />Stock Out</span>
                  <span className="ml-auto text-[11px] text-graphite/80">Daily movement totals</span>
                </div>
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="invInFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#5f8f7a" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#5f8f7a" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="invOutFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d9776c" stopOpacity={0.22} />
                          <stop offset="100%" stopColor="#d9776c" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="#ece7df" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7a746c' }} tickLine={false} axisLine={{ stroke: '#e8e2d9' }} minTickGap={24} />
                      <YAxis tick={{ fontSize: 11, fill: '#7a746c' }} tickLine={false} axisLine={false} allowDecimals={false} width={42} />
                      <Tooltip
                        cursor={{ stroke: '#d8d1c7', strokeDasharray: '4 4' }}
                        contentStyle={{ border: '1px solid #e7e2da', borderRadius: 12, fontSize: 12, boxShadow: '0 10px 30px rgba(28,25,23,0.08)', backgroundColor: '#fffdfa' }}
                        formatter={(value, name) => [formatNumber(Number(Array.isArray(value) ? value[0] : (value ?? 0))), name === 'inQuantity' ? 'Stock In' : 'Stock Out']}
                        labelFormatter={(_label, payload) => {
                          const raw = payload?.[0]?.payload as { date?: string } | undefined
                          return raw?.date ? formatDateLabel(raw.date) : ''
                        }}
                      />
                      <Area type="monotone" dataKey="inQuantity" name="inQuantity" stroke="#5f8f7a" strokeWidth={2.5} fill="url(#invInFill)" activeDot={{ r: 4, strokeWidth: 2, stroke: '#fffdfa' }} dot={false} animationDuration={500} />
                      <Area type="monotone" dataKey="outQuantity" name="outQuantity" stroke="#d9776c" strokeWidth={2.5} fill="url(#invOutFill)" activeDot={{ r: 4, strokeWidth: 2, stroke: '#fffdfa' }} dot={false} animationDuration={500} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="xl:col-span-4">
          <AdminCardHeader title="Stock distribution" description="Current variant availability across the inventory." />
          <AdminCardBody>
            {summary.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading stock distribution</span>
                <Skeleton className="h-[340px] w-full rounded-xl" />
              </div>
            ) : summary.error !== undefined ? (
              <ErrorState message={toUserMessage(summary.error)} onRetry={summary.refetch} />
            ) : !summaryData || summaryData.total === 0 ? (
              <ChartEmpty title="No inventory data" description="Stock distribution will appear when variants have inventory rows." />
            ) : (
              <div className="flex h-full flex-col">
                <div className="relative mx-auto h-[260px] w-full max-w-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={distributionData} dataKey="value" nameKey="name" innerRadius={78} outerRadius={104} paddingAngle={3} cornerRadius={6} stroke="#fffdfa" strokeWidth={3}>
                        {distributionData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ border: '1px solid #e7e2da', borderRadius: 12, fontSize: 12, boxShadow: '0 10px 30px rgba(28,25,23,0.08)', backgroundColor: '#fffdfa' }}
                        formatter={(value, name) => [formatNumber(Number(Array.isArray(value) ? value[0] : (value ?? 0))), String(name ?? '')]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-graphite">Total</p>
                    <p className="mt-1 font-sans text-[2rem] font-semibold tracking-tight text-ink tabular-nums">{summaryData.total}</p>
                    <p className="mt-1 text-[11px] text-graphite">variants</p>
                  </div>
                </div>
                <div className="mt-2 space-y-3">
                  {distributionData.map((entry) => {
                    const pct = summaryData.total > 0 ? Math.round((entry.value / summaryData.total) * 100) : 0
                    return (
                      <div key={entry.name} className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} aria-hidden />
                          <span className="truncate text-[12px] text-graphite">{entry.name}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 text-[12px]">
                          <span className="font-mono tabular-nums text-ink">{entry.value}</span>
                          <span className="w-10 text-right font-mono tabular-nums text-graphite">{pct}%</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="xl:col-span-12">
          <AdminCardHeader title="Top stock movement variants" description="Most active variants by recorded stock movement quantity in the selected period." />
          <AdminCardBody>
            {analytics.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading top movement variants</span>
                <Skeleton className="h-[320px] w-full rounded-xl" />
              </div>
            ) : analytics.error !== undefined ? (
              <ErrorState message={toUserMessage(analytics.error)} onRetry={analytics.refetch} />
            ) : topVariantsData.length === 0 ? (
              <ChartEmpty title="No movement records" description="Top moving variants will appear here when stock movements are recorded." />
            ) : (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-end">
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topVariantsData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }} barGap={4}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#ece7df" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#7a746c' }} tickLine={false} axisLine={{ stroke: '#e8e2d9' }} allowDecimals={false} />
                      <YAxis type="category" dataKey="sku" width={96} tick={{ fontSize: 11, fill: '#5f5a54' }} tickLine={false} axisLine={false} />
                      <Tooltip
                        cursor={{ fill: '#f7f4ef' }}
                        contentStyle={{ border: '1px solid #e7e2da', borderRadius: 12, fontSize: 12, boxShadow: '0 10px 30px rgba(28,25,23,0.08)', backgroundColor: '#fffdfa' }}
                        formatter={(value, name) => [formatNumber(Number(Array.isArray(value) ? value[0] : (value ?? 0))), name === 'inQuantity' ? 'Stock In' : 'Stock Out']}
                        labelFormatter={(_label, payload) => {
                          const row = payload?.[0]?.payload as { productName?: string; sku?: string } | undefined
                          return row ? `${row.productName} (${row.sku})` : String(_label ?? '')
                        }}
                      />
                      <Legend formatter={(value) => (value === 'inQuantity' ? 'Stock In' : 'Stock Out')} />
                      <Bar dataKey="inQuantity" name="inQuantity" fill="#5f8f7a" radius={[0, 6, 6, 0]} maxBarSize={14} animationDuration={500} />
                      <Bar dataKey="outQuantity" name="outQuantity" fill="#d9776c" radius={[0, 6, 6, 0]} maxBarSize={14} animationDuration={500} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 border-t border-line-soft pt-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-graphite">Ranked variants</p>
                  <div className="space-y-2.5">
                    {topVariantsData.slice(0, 5).map((item, index) => (
                      <div key={`${item.variantId ?? 'unknown'}-${item.sku}-${index}`} className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-bone text-[10px] font-semibold text-graphite">{index + 1}</span>
                          <p className="truncate text-[12px] font-medium text-ink" title={item.productName}>{item.productName}</p>
                        </div>
                        <p className="mt-0.5 truncate pl-7 font-mono text-[11px] text-graphite" title={item.sku}>{item.sku} · {formatNumber(item.totalQuantity)} total</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </AdminCardBody>
        </AdminCard>
      </section>

      <AdminCard>
        <AdminCardHeader
          title="Inventory by variant"
          description="Review stock levels across variants and open a variant to manage movements."
        />
        <AdminCardBody className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem_10rem] md:items-end">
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
              onChange={(event) => onStatusChange(event.target.value as StockAlertFilter)}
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
              onChange={(event) => onPageSizeChange(Number(event.target.value) as PageSize)}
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
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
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
                              <span className="block truncate text-[13px] font-medium text-ink">{item.productName}</span>
                              <span className="block truncate text-[11px] text-graphite">Variant details</span>
                            </span>
                          </button>
                        </AdminTableCell>
                        <AdminTableCell className="font-mono text-[12px] text-graphite">{item.sku}</AdminTableCell>
                        <AdminTableCell className="text-[12px] text-graphite">{item.color ?? '—'}</AdminTableCell>
                        <AdminTableCell className="text-[12px] text-graphite">{item.size ?? '—'}</AdminTableCell>
                        <AdminTableCell align="right" className="font-mono tabular-nums">{item.available}</AdminTableCell>
                        <AdminTableCell align="right" className="font-mono tabular-nums text-graphite">{item.quantity}</AdminTableCell>
                        <AdminTableCell align="right" className="font-mono tabular-nums text-graphite">{item.reservedQuantity}</AdminTableCell>
                        <AdminTableCell>
                          <AdminBadge size="sm" variant={badge.variant}>{badge.label}</AdminBadge>
                        </AdminTableCell>
                        <AdminTableCell align="right">
                          <div className="flex justify-end gap-2">
                            <Action size="sm" variant="outline" onClick={() => setSelectedItem(item)}>
                              Manage
                            </Action>
                          </div>
                        </AdminTableCell>
                      </AdminTableRow>
                    )
                  })}
                </tbody>
              </AdminTable>

              {pagination && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
                  <p className="text-graphite">
                    Page {pagination.page} of {Math.max(1, pagination.totalPages)} · {pagination.total} variant{pagination.total === 1 ? '' : 's'}
                  </p>
                  <div className="flex gap-2">
                    <Action
                      size="sm"
                      variant="outline"
                      disabled={pagination.page <= 1 || table.isLoading}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Action>
                    <Action
                      size="sm"
                      variant="outline"
                      disabled={pagination.page >= pagination.totalPages || table.isLoading}
                      onClick={() => setPage((p) => p + 1)}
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

      <AdminCard>
        <AdminCardHeader
          title="Inventory details"
          description={selectedLabel}
          action={
            selectedItem ? (
              <Action to={`/admin/products/${selectedItem.productId}`} variant="outline" size="sm">
                Open product
              </Action>
            ) : undefined
          }
        />
        <AdminCardBody>
          {!selectedItem ? (
            <EmptyState
              align="left"
              eyebrow="No variant selected"
              title="Select a variant from the table"
              description="Choose a variant to view physical, reserved, and available stock, then record stock movements."
            />
          ) : selectedInventory.isLoading ? (
            <div className="space-y-3" role="status" aria-busy="true">
              <span className="sr-only">Loading inventory details</span>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : selectedInventory.error !== undefined ? (
            <ErrorState message={toUserMessage(selectedInventory.error)} onRetry={selectedInventory.refetch} />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-[12px] text-graphite">
                <span className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-2.5 py-1.5">
                  <ArrowUpFromLine size={13} aria-hidden /> On hand: <span className="font-mono tabular-nums text-ink">{selectedInventory.data?.quantity ?? 0}</span>
                </span>
                <span className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-2.5 py-1.5">
                  <Boxes size={13} aria-hidden /> Reserved: <span className="font-mono tabular-nums text-ink">{selectedInventory.data?.reservedQuantity ?? 0}</span>
                </span>
                <span className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-2.5 py-1.5">
                  <ArrowDownToLine size={13} aria-hidden /> Available: <span className="font-mono tabular-nums text-ink">{selectedInventory.data?.available ?? 0}</span>
                </span>
                {selectedInventory.data ? (
                  <AdminBadge size="sm" variant={stockStatus(selectedInventory.data.available).variant}>
                    {stockStatus(selectedInventory.data.available).label}
                  </AdminBadge>
                ) : (
                  <AdminBadge size="sm">No stock row</AdminBadge>
                )}
              </div>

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
          )}
        </AdminCardBody>
      </AdminCard>
    </div>
  )
}
