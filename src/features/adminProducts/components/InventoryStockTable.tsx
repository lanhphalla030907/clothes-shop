import { useState } from 'react'
import {
  PackageCheck,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { EmptyState, ErrorState } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { fetchStockAlerts } from '@/features/adminDashboard/api'
import { toUserMessage } from '@/lib/api/errors'
import type { StockAlertFilter, StockAlertsResponse } from '@/types/api'

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const
type PageSize = (typeof PAGE_SIZE_OPTIONS)[number]

const STATUS_TABS: Array<{ value: StockAlertFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'in', label: 'In stock' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' },
]

function statusBadge(status: string) {
  if (status === 'IN_STOCK') return { label: 'In stock', variant: 'success' as const }
  if (status === 'LOW_STOCK') return { label: 'Low stock', variant: 'warning' as const }
  return { label: 'Out of stock', variant: 'danger' as const }
}

export default function InventoryStockTable() {
  const [status, setStatus] = useState<StockAlertFilter>('all')
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<PageSize>(10)

  const query = {
    page,
    limit: pageSize,
    status,
    search: appliedSearch.trim() || undefined,
  }

  const stock = useAsyncResource<StockAlertsResponse>(
    (signal) => fetchStockAlerts(query, signal),
    [page, pageSize, status, appliedSearch],
  )

  const items = stock.data?.items ?? []
  const pagination = stock.data?.pagination

  const applySearch = () => {
    setAppliedSearch(searchInput)
    setPage(1)
  }

  const resetFilters = () => {
    setStatus('all')
    setSearchInput('')
    setAppliedSearch('')
    setPage(1)
  }

  const firstRow =
    pagination === undefined || pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.limit + 1
  const lastRow =
    pagination === undefined
      ? 0
      : Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border border-line bg-paper-pure shadow-xs">
      {/* Header */}
      <div className="border-b border-line px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">
              Inventory stock
            </h2>
            <p className="mt-0.5 text-[12px] text-graphite">
              Every variant with an inventory row. Use the filters or search to narrow the list.
            </p>
          </div>
          <button
            type="button"
            onClick={() => stock.refetch()}
            disabled={stock.isRefreshing}
            className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-line bg-paper px-2.5 text-[12px] font-medium text-graphite transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={stock.isRefreshing ? 'animate-spin' : ''}
              aria-hidden
            />
            Refresh
          </button>
        </div>

        {/* Status Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatus(tab.value)
                setPage(1)
              }}
              aria-pressed={status === tab.value}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                status === tab.value
                  ? 'bg-ink text-paper shadow-xs'
                  : 'bg-bone text-graphite hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search + Per page */}
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ash"
              aria-hidden
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applySearch()
              }}
              placeholder="Search by product name or SKU"
              className="h-9 w-full rounded-lg border border-line bg-paper pl-8 pr-3 text-[12.5px] text-ink placeholder-ash focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={applySearch}
              className="h-9 rounded-lg bg-ink px-3.5 text-[12.5px] font-semibold text-paper hover:bg-ink-soft"
            >
              Apply
            </button>

            {(status !== 'all' || appliedSearch !== '') && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 rounded-lg border border-line px-3 text-[12px] font-medium text-graphite hover:border-ink hover:text-ink"
              >
                Reset
              </button>
            )}

            <select
              value={String(pageSize)}
              onChange={(e) => {
                setPageSize(Number(e.target.value) as PageSize)
                setPage(1)
              }}
              aria-label="Per page"
              className="h-9 rounded-lg border border-line bg-paper px-2.5 text-[12.5px] text-ink focus:border-ink focus:outline-none"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {stock.isLoading ? (
        <div className="space-y-2 p-4 sm:p-6">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : stock.error !== undefined ? (
        <div className="p-4 sm:p-6">
          <ErrorState message={toUserMessage(stock.error)} onRetry={stock.refetch} />
        </div>
      ) : items.length === 0 ? (
        <div className="p-4 sm:p-6">
          <EmptyState
            align="left"
            eyebrow="No inventory rows"
            title="No variants match the current filters"
            description="Try a different search term or stock status filter."
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-canvas/40">
                <tr>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Product
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    SKU
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Available
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    On hand
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Reserved
                  </th>
                  <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {items.map((item) => {
                  const badge = statusBadge(item.status)
                  return (
                    <tr key={item.variantId} className="hover:bg-bone/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {item.productImage ? (
                            <img
                              src={item.productImage}
                              alt=""
                              className="size-9 shrink-0 rounded-md border border-line object-cover bg-bone"
                            />
                          ) : (
                            <div className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-bone text-graphite">
                              <PackageCheck size={15} aria-hidden />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-ink">
                              {item.productName}
                            </p>
                            {(item.color || item.size) && (
                              <p className="truncate text-[11px] text-graphite">
                                {[item.color, item.size].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[12px] text-graphite">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-ink">
                        {item.available}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-graphite">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-graphite">
                        {item.reservedQuantity}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <AdminBadge size="sm" variant={badge.variant}>
                          {badge.label}
                        </AdminBadge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <ul className="divide-y divide-line-soft lg:hidden">
            {items.map((item) => {
              const badge = statusBadge(item.status)
              return (
                <li key={item.variantId} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {item.productImage ? (
                        <img
                          src={item.productImage}
                          alt=""
                          className="size-10 shrink-0 rounded-lg border border-line object-cover bg-bone"
                        />
                      ) : (
                        <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-bone text-graphite">
                          <PackageCheck size={16} aria-hidden />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-ink">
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
                </li>
              )
            })}
          </ul>

          {/* Pagination */}
          {pagination && (
            <div className="flex flex-col gap-3 border-t border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-[12px] text-graphite">
                {firstRow}–{lastRow} of {pagination.total}
                <span className="mx-1.5 text-ash">·</span>
                Page {pagination.page} of {Math.max(1, pagination.totalPages)}
              </p>
              <div className="flex items-center gap-2">
                <Action
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1 || stock.isLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} aria-hidden />
                  Previous
                </Action>
                <Action
                  variant="outline"
                  size="sm"
                  disabled={
                    pagination.page >= pagination.totalPages || stock.isLoading
                  }
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight size={14} aria-hidden />
                </Action>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}