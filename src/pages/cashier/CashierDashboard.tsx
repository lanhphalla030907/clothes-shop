import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ReceiptText, RefreshCw } from 'lucide-react'
import { AdminCard, AdminCardBody, AdminCardHeader } from '@/components/admin/AdminCard'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { ErrorState } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import { Action } from '@/components/ui/Action'
import { fetchCashierDashboard } from '@/features/cashier/api'
import { CashierDailySalesChart } from '@/features/cashier/components/CashierDailySalesChart'
import { CashierPaymentBreakdown } from '@/features/cashier/components/CashierPaymentBreakdown'
import { CashierSaleDetailModal } from '@/features/cashier/components/CashierSaleDetailModal'
import { CashierSummaryCards } from '@/features/cashier/components/CashierSummaryCards'
import { CashierTransactionsTable } from '@/features/cashier/components/CashierTransactionsTable'
import {
  collectCurrencies,
  resolvePresetRange,
  type CashierRangePreset,
} from '@/features/cashier/reporting'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { toUserMessage } from '@/lib/api/errors'

const PRESET_OPTIONS: ReadonlyArray<{ id: CashierRangePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '14d', label: 'Last 14 days' },
  { id: '30d', label: 'Last 30 days' },
]

export default function CashierDashboard() {
  const [preset, setPreset] = useState<CashierRangePreset>('7d')
  const [selectedCurrency, setSelectedCurrency] = useState<string>('')
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null)

  const range = useMemo(() => resolvePresetRange(preset), [preset])

  const dashboard = useAsyncResource(
    (signal) => fetchCashierDashboard({ from: range.from, to: range.to }, signal),
    [range.from, range.to],
  )

  const data = dashboard.data
  const availableCurrencies = useMemo(
    () => collectCurrencies(data?.dailySales, data?.paymentMethods, data?.today.currencies),
    [data],
  )

  const activeCurrency =
    selectedCurrency && availableCurrencies.includes(selectedCurrency)
      ? selectedCurrency
      : availableCurrencies[0] ?? 'USD'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Cashier Terminal"
        title="Cashier Dashboard"
        description="Live POS shift summary, payment mix, and completed in-store sales in Asia/Phnom_Penh."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={dashboard.refetch}
              disabled={dashboard.isRefreshing}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-paper-pure px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={dashboard.isRefreshing ? 'animate-spin' : ''}
                aria-hidden
              />
              <span>Refresh</span>
            </button>
            <Action to="/admin/pos" size="sm">
              <ReceiptText size={15} aria-hidden />
              <span>Open Point of Sale</span>
            </Action>
          </div>
        }
      />

      {dashboard.error !== undefined && (
        <ErrorState
          message={toUserMessage(dashboard.error)}
          onRetry={dashboard.refetch}
        />
      )}

      <CashierSummaryCards
        todayDate={data?.today.date}
        currencies={data?.today.currencies}
        methods={data?.today.methods}
        loading={dashboard.isLoading}
      />

      {/* Analytics Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper-pure px-4 py-3 shadow-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Reporting window">
          <span className="mr-1 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-graphite">
            Window
          </span>
          {PRESET_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={preset === option.id}
              onClick={() => setPreset(option.id)}
              className={`h-8 rounded-lg border px-3 text-[12.5px] font-medium transition-colors ${
                preset === option.id
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-paper text-graphite hover:border-ink hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-graphite">
            Currency
          </span>
          {(availableCurrencies.length > 0 ? availableCurrencies : ['USD', 'KHR']).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={activeCurrency === code}
              onClick={() => setSelectedCurrency(code)}
              className={`h-8 rounded-lg border px-3 font-mono text-[12px] font-semibold transition-colors ${
                activeCurrency === code
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-paper text-graphite hover:border-ink hover:text-ink'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Analytics: Daily Sales Chart + Payment Method Breakdown */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <AdminCard className="xl:col-span-2">
          <AdminCardHeader
            title={`Daily Sales (${activeCurrency})`}
            description={`Completed POS sales and transaction volume from ${range.from} to ${range.to}.`}
          />
          <AdminCardBody>
            {dashboard.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading daily sales chart</span>
                <Skeleton className="h-64 w-full rounded-lg" />
              </div>
            ) : (
              <CashierDailySalesChart
                dailySales={data?.dailySales ?? []}
                currency={activeCurrency}
                from={data?.from ?? range.from}
                to={data?.to ?? range.to}
              />
            )}
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            title={`Payment Method Breakdown (${activeCurrency})`}
            description="Cash, ABA QR, and card terminal totals kept separate by currency."
          />
          <AdminCardBody>
            {dashboard.isLoading ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading payment method breakdown</span>
                <Skeleton className="h-44 w-full rounded-lg" />
              </div>
            ) : (
              <CashierPaymentBreakdown
                methods={data?.paymentMethods ?? []}
                currency={activeCurrency}
              />
            )}
          </AdminCardBody>
        </AdminCard>
      </div>

      {/* Recent Transactions */}
      <AdminCard>
        <AdminCardHeader
          title="Recent Transactions"
          description="Latest completed POS sales in the selected window."
          action={
            <Link
              to="/cashier/sales"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink transition-colors hover:text-graphite"
            >
              <span>View sales history</span>
              <ArrowRight size={14} aria-hidden />
            </Link>
          }
        />
        <CashierTransactionsTable
          rows={data?.recentTransactions}
          isLoading={dashboard.isLoading}
          onSelectSale={setDetailOrderId}
        />
      </AdminCard>

      <CashierSaleDetailModal
        orderId={detailOrderId}
        onClose={() => setDetailOrderId(null)}
      />
    </div>
  )
}
