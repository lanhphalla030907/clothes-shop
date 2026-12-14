import { useEffect, useMemo } from 'react'
import {
  ClipboardList,
  Info,
  RefreshCw,
  ShoppingBag,
  Store,
  Wallet,
} from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { EmptyState, ErrorState, InlineNotice } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import {
  AdminTable,
  AdminTableCell,
  AdminTableHead,
  AdminTableHeaderCell,
  AdminTableRow,
} from '@/components/admin/AdminTable'
import { formatMoney } from '@/lib/money'
import { toUserMessage } from '@/lib/api/errors'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import type {
  CollectedRevenueCurrency,
  CollectedRevenuePaymentMethod,
  CollectedRevenueTrendBucket,
  FinanceTrendGranularity,
} from '@/types/api'
import {
  fetchFinanceCollectedRevenue,
  fetchFinanceCollectedRevenueTrend,
} from '../api'
import type { AppliedFinanceFilters } from '../hooks/useFinanceFilters'
import {
  collectedChannelLabel,
  collectedMethodLabel,
  formatCount,
  formatFinanceRange,
  granularityLabel,
  isFinanceGranularity,
} from '../utils'
import { FinanceKpiCard } from './FinanceKpiCard'
import { CollectedRevenueTrendChart } from './CollectedRevenueTrendChart'

type CollectedRevenueSectionProps = {
  filters: AppliedFinanceFilters
  params: URLSearchParams
  onCurrencies: (currencies: readonly string[]) => void
}

const sharePercent = (amount: string, total: string): string | null => {
  const denominator = Number(total)
  if (!Number.isFinite(denominator) || denominator === 0) return null
  const value = Number(amount) / denominator
  if (!Number.isFinite(value)) return null
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
}

/**
 * Unified collected revenue from the online shop and the physical store POS.
 *
 * The summary cards and the breakdown table are two views of the same backend
 * qualifying set: online totals never include POS money, and a POS transaction
 * is never relabelled as ABA PayWay. The trend is read from its own endpoint,
 * which uses the same cash-event rules. No money is summed in this component;
 * `totalCollected` is displayed exactly as the API returned it.
 */
export function CollectedRevenueSection({
  filters,
  params,
  onCurrencies,
}: CollectedRevenueSectionProps) {
  const granularity: FinanceTrendGranularity = isFinanceGranularity(
    params.get('granularity'),
  )
    ? (params.get('granularity') as FinanceTrendGranularity)
    : 'day'

  const query = useMemo(
    () => ({
      from: filters.from,
      to: filters.to,
      currency: filters.currency,
    }),
    [filters.from, filters.to, filters.currency],
  )

  const summary = useAsyncResource(
    (signal) => fetchFinanceCollectedRevenue(query, signal),
    [query],
  )

  const trendQuery = useMemo(
    () => ({ ...query, granularity }),
    [query, granularity],
  )

  const trend = useAsyncResource(
    (signal) => fetchFinanceCollectedRevenueTrend(trendQuery, signal),
    [trendQuery],
  )

  useEffect(() => {
    const currencies = new Set<string>()
    for (const row of summary.data?.byCurrency ?? []) {
      currencies.add(row.currency)
    }
    for (const series of trend.data?.series ?? []) {
      currencies.add(series.currency)
    }
    if (currencies.size > 0) onCurrencies([...currencies])
  }, [summary.data, trend.data, onCurrencies])

  const rows = summary.data?.byCurrency ?? []
  const isRefreshing = summary.isRefreshing || trend.isRefreshing

  const refresh = () => {
    summary.refetch()
    trend.refetch()
  }

  return (
    <section className="space-y-5" aria-label="Collected revenue">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px]">
          {summary.data && (
            <div className="flex items-baseline gap-1.5">
              <dt className="text-graphite">Reporting window</dt>
              <dd className="font-medium text-ink">
                {formatFinanceRange(summary.data.range)}
              </dd>
            </div>
          )}
          <div className="flex items-baseline gap-1.5">
            <dt className="text-graphite">Basis</dt>
            <dd className="font-medium text-ink">Cash event</dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt className="text-graphite">Trend</dt>
            <dd className="font-medium text-ink">
              {granularityLabel(granularity)}
            </dd>
          </div>
          {summary.data && (
            <div className="flex items-baseline gap-1.5">
              <dt className="text-graphite">Timezone</dt>
              <dd className="font-medium text-ink">
                {summary.data.range.timezone}
              </dd>
            </div>
          )}
        </dl>
        <Action
          variant="outline"
          size="sm"
          onClick={refresh}
          disabled={isRefreshing}
        >
          <RefreshCw size={14} strokeWidth={1.8} aria-hidden />
          Refresh
        </Action>
      </div>

      <p className="flex items-start gap-2 border border-line bg-bone px-4 py-3 text-[12px] leading-relaxed text-graphite">
        <Info
          size={14}
          strokeWidth={1.8}
          aria-hidden
          className="mt-0.5 shrink-0 text-graphite"
        />
        <span>
          Collected revenue is dated by when the money moved, so it has no
          delivered/booked basis. Cancelled orders, failed or expired payments,
          and unconfirmed terminal attempts are excluded. Revenue is counted once
          per order.
        </span>
      </p>

      {summary.error !== undefined && summary.data === undefined && (
        <ErrorState
          message={toUserMessage(summary.error)}
          onRetry={summary.refetch}
        />
      )}

      {summary.error !== undefined && summary.data !== undefined && (
        <InlineNotice message={toUserMessage(summary.error)} />
      )}

      {trend.error !== undefined && trend.data !== undefined && (
        <InlineNotice message={toUserMessage(trend.error)} />
      )}

      {isRefreshing && (
        <p className="text-[12px] text-graphite" role="status">
          Refreshing collected revenue…
        </p>
      )}

      {summary.isLoading && summary.data === undefined && <CollectedSkeleton />}

      {!summary.isLoading && summary.data !== undefined && rows.length === 0 && (
        <EmptyState
          align="left"
          eyebrow="No collected money"
          title="No online or POS collections in this reporting window"
          description="Change the date range or currency. Pending, failed, expired and cancelled transactions never appear here."
          action={
            <Action variant="outline" size="sm" onClick={refresh}>
              Refresh
            </Action>
          }
        />
      )}

      {rows.length > 1 && (
        <p className="border border-line bg-bone px-4 py-3 text-[12.5px] leading-relaxed text-graphite">
          Multiple currencies are present. Each currency is reported in its own
          panel; amounts are never converted or added together.
        </p>
      )}

      {rows.map((row) => (
        <CollectedCurrencyPanel
          key={row.currency}
          row={row}
          buckets={
            trend.data?.series.find(
              (series) => series.currency === row.currency,
            )?.buckets ?? []
          }
          granularity={granularity}
        />
      ))}
    </section>
  )
}

function CollectedCurrencyPanel({
  row,
  buckets,
  granularity,
}: {
  row: CollectedRevenueCurrency
  buckets: readonly CollectedRevenueTrendBucket[]
  granularity: FinanceTrendGranularity
}) {
  return (
    <section
      className="card-premium overflow-hidden"
      aria-label={`${row.currency} collected revenue`}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-8 place-items-center rounded-md bg-ink font-mono text-[10px] font-semibold tracking-[0.06em] text-paper">
            {row.currency.slice(0, 3)}
          </span>
          <span>
            <span className="block font-mono text-[13px] font-semibold tracking-[0.08em] text-ink">
              {row.currency}
            </span>
            <span className="block text-[11px] text-graphite">
              {formatCount(row.orderCount)} qualifying{' '}
              {row.orderCount === 1 ? 'order' : 'orders'}
            </span>
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 border border-success/25 bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
          <span aria-hidden className="size-1.5 rounded-full bg-success" />
          Online + POS reconciled
        </span>
      </header>

      <div className="space-y-6 p-5 sm:p-6">
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FinanceKpiCard
            emphasis="hero"
            tone="info"
            icon={Wallet}
            label="Total collected revenue"
            value={formatMoney(row.totalCollected, row.currency)}
            hint="Online shop plus physical store POS."
            tooltip="Actual money collected in this window. It is not order subtotal, estimated revenue, or uncollected receivables."
            className="card-premium"
          />
          <FinanceKpiCard
            tone="info"
            icon={ShoppingBag}
            label="Online shop revenue"
            value={formatMoney(row.online.collected, row.currency)}
            hint={`${formatCount(row.online.orderCount)} ${
              row.online.orderCount === 1 ? 'order' : 'orders'
            } · ABA PayWay and COD.`}
            tooltip="Successful ABA PayWay payments plus completed cash-on-delivery collections. Pending or failed online payments are excluded."
            className="card-premium"
          />
          <FinanceKpiCard
            tone="positive"
            icon={Store}
            label="POS revenue"
            value={formatMoney(row.pos.collected, row.currency)}
            hint={`${formatCount(row.pos.orderCount)} ${
              row.pos.orderCount === 1 ? 'sale' : 'sales'
            } · Cash, card terminal and ABA QR.`}
            tooltip="Confirmed physical-store sales taken by cash, card terminal, or a cashier-verified ABA Merchant QR payment. Failed or unconfirmed attempts are excluded and no POS sale is ever classified as ABA PayWay."
            className="card-premium"
          />
          <FinanceKpiCard
            icon={ClipboardList}
            label="Qualifying orders"
            value={formatCount(row.orderCount)}
            hint="Orders with money collected in this window."
            tooltip="One order is counted once even if it has more than one payment attempt."
            className="card-premium"
          />
        </dl>

        <PaymentMethodBreakdown row={row} />

        <section aria-labelledby={`collected-trend-${row.currency}`}>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3
                id={`collected-trend-${row.currency}`}
                className="text-[15px] font-semibold text-ink"
              >
                Collected over time
              </h3>
              <p className="mt-0.5 text-[12px] leading-relaxed text-graphite">
                Online, POS and total collected money in {row.currency}.
              </p>
            </div>
            <p className="text-[11px] text-ash">
              {granularityLabel(granularity)} buckets
            </p>
          </div>
          <div className="mt-3">
            {buckets.length === 0 ? (
              <p className="border border-line bg-bone px-4 py-6 text-[13px] text-graphite">
                No trend periods for this currency in the reporting window.
              </p>
            ) : (
              <CollectedRevenueTrendChart
                key={`${row.currency}-${granularity}`}
                buckets={buckets}
                currency={row.currency}
                granularity={granularity}
              />
            )}
          </div>
        </section>
      </div>
    </section>
  )
}

function PaymentMethodBreakdown({ row }: { row: CollectedRevenueCurrency }) {
  return (
    <section aria-labelledby={`collected-methods-${row.currency}`}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3
            id={`collected-methods-${row.currency}`}
            className="text-[15px] font-semibold text-ink"
          >
            Payment method breakdown
          </h3>
          <p className="mt-0.5 text-[12px] leading-relaxed text-graphite">
            Methods are read from the persisted transaction and stay inside their
            channel.
          </p>
        </div>
        <p className="text-[11px] text-ash">All amounts in {row.currency}</p>
      </div>

      {row.paymentMethods.length === 0 ? (
        <p className="mt-3 border border-line bg-bone px-4 py-6 text-[13px] text-graphite">
          No qualifying payment methods in this window.
        </p>
      ) : (
        <div className="mt-3">
          <AdminTable>
            <caption className="sr-only">
              {row.currency} collected revenue by channel and payment method
            </caption>
            <AdminTableHead>
              <tr>
                <AdminTableHeaderCell>Channel</AdminTableHeaderCell>
                <AdminTableHeaderCell>Payment method</AdminTableHeaderCell>
                <AdminTableHeaderCell className="text-right">Orders</AdminTableHeaderCell>
                <AdminTableHeaderCell className="text-right">
                  Collected
                </AdminTableHeaderCell>
                <AdminTableHeaderCell className="text-right">
                  Share
                </AdminTableHeaderCell>
              </tr>
            </AdminTableHead>
            <tbody>
              {row.paymentMethods.map((method) => (
                <PaymentMethodRow
                  key={`${method.channel}-${method.method}`}
                  row={row}
                  method={method}
                />
              ))}
              <AdminTableRow className="bg-bone/60 font-semibold">
                <AdminTableCell>All channels</AdminTableCell>
                <AdminTableCell>Total collected</AdminTableCell>
                <AdminTableCell className="text-right font-mono tabular-nums">
                  {formatCount(row.orderCount)}
                </AdminTableCell>
                <AdminTableCell className="text-right font-mono tabular-nums">
                  {formatMoney(row.totalCollected, row.currency)}
                </AdminTableCell>
                <AdminTableCell className="text-right font-mono tabular-nums">
                  100.0%
                </AdminTableCell>
              </AdminTableRow>
            </tbody>
          </AdminTable>
        </div>
      )}
    </section>
  )
}

function PaymentMethodRow({
  row,
  method,
}: {
  row: CollectedRevenueCurrency
  method: CollectedRevenuePaymentMethod
}) {
  const share = sharePercent(method.collected, row.totalCollected)

  return (
    <AdminTableRow>
      <AdminTableCell>
        <ChannelBadge channel={method.channel} />
      </AdminTableCell>
      <AdminTableCell>
        <span className="font-medium text-ink">
          {collectedMethodLabel(method.method)}
        </span>
        <span className="ml-2 font-mono text-[10.5px] text-ash">
          {method.method}
        </span>
      </AdminTableCell>
      <AdminTableCell className="text-right font-mono tabular-nums">
        {formatCount(method.orderCount)}
      </AdminTableCell>
      <AdminTableCell className="text-right font-mono font-medium tabular-nums">
        {formatMoney(method.collected, row.currency)}
      </AdminTableCell>
      <AdminTableCell className="text-right font-mono tabular-nums text-graphite">
        {share ?? '—'}
      </AdminTableCell>
    </AdminTableRow>
  )
}

function ChannelBadge({
  channel,
}: {
  channel: CollectedRevenuePaymentMethod['channel']
}) {
  const isPos = channel === 'POS'
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] font-semibold ${
        isPos
          ? 'border-success/25 bg-success-soft text-success'
          : 'border-info/25 bg-info-soft text-info'
      }`}
    >
      {isPos ? (
        <Store size={11} strokeWidth={2} aria-hidden />
      ) : (
        <ShoppingBag size={11} strokeWidth={2} aria-hidden />
      )}
      {collectedChannelLabel(channel)}
    </span>
  )
}

const CollectedSkeleton = () => (
  <div
    className="card-premium p-5 sm:p-6"
    role="status"
    aria-busy="true"
    aria-label="Loading collected revenue"
  >
    <span className="sr-only">Loading collected revenue</span>
    <div className="flex items-center justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-5 w-44" />
      </div>
      <Skeleton className="h-8 w-28" />
    </div>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="rounded-xl border border-line bg-paper p-5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-3 h-7 w-32" />
          <Skeleton className="mt-3 h-2.5 w-full" />
        </div>
      ))}
    </div>
    <Skeleton className="mt-5 h-40 w-full" />
  </div>
)
