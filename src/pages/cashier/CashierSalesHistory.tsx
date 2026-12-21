import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Lock, Search, X } from 'lucide-react'
import { AdminCard } from '@/components/admin/AdminCard'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { ErrorState } from '@/components/account/States'
import { fetchCashierSales } from '@/features/cashier/api'
import { CashierSaleDetailModal } from '@/features/cashier/components/CashierSaleDetailModal'
import { CashierTransactionsTable } from '@/features/cashier/components/CashierTransactionsTable'
import {
  addDaysCalendar,
  calendarDateInBusinessTz,
} from '@/features/cashier/reporting'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { toUserMessage } from '@/lib/api/errors'
import type { PosPaymentMethod } from '@/types/api'

const PAGE_LIMIT = 20

const PAYMENT_METHOD_OPTIONS: ReadonlyArray<{
  value: '' | PosPaymentMethod
  label: string
}> = [
  { value: '', label: 'All methods' },
  { value: 'CASH', label: 'Cash' },
  { value: 'QR_CODE', label: 'QR Code (ABA)' },
  { value: 'CARD_TERMINAL', label: 'Card terminal' },
]

export default function CashierSalesHistory() {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'' | PosPaymentMethod>('')
  const [page, setPage] = useState(1)
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch((current) => {
        if (current === searchInput) return current
        setPage(1)
        return searchInput
      })
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const sales = useAsyncResource(
    (signal) =>
      fetchCashierSales(
        {
          page,
          limit: PAGE_LIMIT,
          from: fromDate || undefined,
          to: toDate || undefined,
          paymentMethod: paymentMethod || undefined,
          search: debouncedSearch || undefined,
        },
        signal,
      ),
    [page, fromDate, toDate, paymentMethod, debouncedSearch],
  )

  const pagination = sales.data?.pagination
  const items = sales.data?.items
  const today = calendarDateInBusinessTz()

  const applyDatePreset = (days: number | null) => {
    setPage(1)
    if (days === null) {
      setFromDate('')
      setToDate('')
      return
    }
    if (days === 0) {
      setFromDate(today)
      setToDate(today)
      return
    }
    setFromDate(addDaysCalendar(today, -(days - 1)))
    setToDate(today)
  }

  const clearFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setFromDate('')
    setToDate('')
    setPaymentMethod('')
    setPage(1)
  }

  const hasFilters = Boolean(
    searchInput || fromDate || toDate || paymentMethod,
  )

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Cashier Records"
        title="Sales History"
        description="Read-only ledger of completed POS transactions. Filter by transaction ID, date range, or payment method."
        action={
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] text-graphite">
            <Lock size={13} aria-hidden />
            <span>Completed sales are immutable</span>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="space-y-4 rounded-xl border border-line bg-paper-pure p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {/* Transaction ID search */}
          <div className="lg:col-span-2">
            <label
              htmlFor="cashier-sales-search"
              className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-graphite"
            >
              Transaction ID or Order No.
            </label>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ash"
                aria-hidden
              />
              <input
                id="cashier-sales-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by transaction ID (e.g. PS26...)"
                className="h-10 w-full rounded-lg border border-line bg-paper pr-9 pl-9 text-[13.5px] text-ink placeholder:text-ash focus:border-ink focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('')
                    setDebouncedSearch('')
                    setPage(1)
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-graphite hover:text-ink"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label
              htmlFor="cashier-sales-method"
              className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-graphite"
            >
              Payment Method
            </label>
            <select
              id="cashier-sales-method"
              value={paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value as '' | PosPaymentMethod)
                setPage(1)
              }}
              className="h-10 w-full rounded-lg border border-line bg-paper px-3 text-[13.5px] text-ink focus:border-ink focus:outline-none"
            >
              {PAYMENT_METHOD_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Quick date presets */}
          <div>
            <span className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-graphite">
              Quick Date
            </span>
            <div className="flex h-10 items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyDatePreset(null)}
                className={`flex-1 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition-colors ${
                  !fromDate && !toDate
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-paper text-graphite hover:border-ink hover:text-ink'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => applyDatePreset(0)}
                className={`flex-1 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition-colors ${
                  fromDate === today && toDate === today
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-paper text-graphite hover:border-ink hover:text-ink'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => applyDatePreset(7)}
                className={`flex-1 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition-colors ${
                  fromDate === addDaysCalendar(today, -6) && toDate === today
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-paper text-graphite hover:border-ink hover:text-ink'
                }`}
              >
                7d
              </button>
            </div>
          </div>
        </div>

        {/* Custom date inputs */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line-soft pt-3">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="cashier-sales-from"
                className="mb-1 block text-[11px] font-medium text-graphite"
              >
                From Date
              </label>
              <input
                id="cashier-sales-from"
                type="date"
                value={fromDate}
                max={toDate || today}
                onChange={(e) => {
                  setFromDate(e.target.value)
                  setPage(1)
                }}
                className="h-9 rounded-lg border border-line bg-paper px-2.5 text-[13px] text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="cashier-sales-to"
                className="mb-1 block text-[11px] font-medium text-graphite"
              >
                To Date
              </label>
              <input
                id="cashier-sales-to"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                max={today}
                onChange={(e) => {
                  setToDate(e.target.value)
                  setPage(1)
                }}
                className="h-9 rounded-lg border border-line bg-paper px-2.5 text-[13px] text-ink focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-9 rounded-lg border border-line bg-paper px-3 text-[12.5px] font-medium text-graphite transition-colors hover:border-ink hover:text-ink"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {sales.error !== undefined && (
        <ErrorState message={toUserMessage(sales.error)} onRetry={sales.refetch} />
      )}

      <AdminCard>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5 sm:px-6">
          <p className="text-[13px] font-medium text-graphite">
            {pagination
              ? `${pagination.total} ${pagination.total === 1 ? 'transaction' : 'transactions'} found`
              : 'Loading POS transactions…'}
          </p>
        </div>

        <CashierTransactionsTable
          rows={items}
          isLoading={sales.isLoading}
          onSelectSale={setDetailOrderId}
          emptyTitle={hasFilters ? 'No matching POS transactions' : 'No POS sales recorded yet'}
          emptyDescription={
            hasFilters
              ? 'Try clearing or widening your date, payment method, or transaction ID filter.'
              : 'Completed POS sales will appear here automatically.'
          }
        />

        {pagination && pagination.totalPages > 0 && (
          <nav
            aria-label="Sales history pagination"
            className="flex items-center justify-between gap-3 border-t border-line bg-canvas/30 px-5 py-3 sm:px-6"
          >
            <p className="font-mono text-[12px] text-graphite">
              Page <span className="font-semibold text-ink">{pagination.page}</span> of{' '}
              <span className="font-semibold text-ink">{pagination.totalPages}</span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-paper-pure px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} aria-hidden />
                <span>Prev</span>
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-paper-pure px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight size={15} aria-hidden />
              </button>
            </div>
          </nav>
        )}
      </AdminCard>

      <CashierSaleDetailModal
        orderId={detailOrderId}
        onClose={() => setDetailOrderId(null)}
      />
    </div>
  )
}
