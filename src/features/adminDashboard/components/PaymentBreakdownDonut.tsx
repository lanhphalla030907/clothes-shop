import { ShoppingBag, Store } from 'lucide-react'
import { EmptyState } from '@/components/account/States'
import { PaymentDonutChart } from '@/features/shared/charts'
import { formatCount } from '@/features/finance/utils'
import { formatMoney } from '@/lib/money'
import type { CollectedRevenueCurrency } from '@/types/api'
import {
  collectedRevenueBreakdown,
  type CollectedBreakdownChannel,
  type CollectedBreakdownMethod,
} from '../reporting'

interface PaymentBreakdownDonutProps {
  rows: readonly CollectedRevenueCurrency[]
  currency?: string
  onCurrencyChange: (currency: string) => void
}

const CHANNEL_COLORS: Record<CollectedBreakdownChannel['key'], string> = {
  online: 'var(--color-finance-net)',
  pos: 'var(--color-finance-shipping)',
}

export function PaymentBreakdownDonut({
  rows,
  currency,
  onCurrencyChange,
}: PaymentBreakdownDonutProps) {
  const selected =
    rows.find((row) => row.currency === currency) ?? rows[0]

  if (!selected) {
    return (
      <EmptyState
        align="left"
        eyebrow="Payment collection"
        title="No collections for this period"
        description="Successful online payments, completed COD collections and confirmed POS payments will appear once money moves."
      />
    )
  }

  const breakdown = collectedRevenueBreakdown(selected)
  const [online, pos] = breakdown.channels
  const chartSegments = breakdown.channels
    .filter((channel) => channel.value > 0)
    .map((channel) => ({
      key: channel.key,
      label: channel.label,
      value: channel.value,
      amount: channel.amount,
      share: channel.share,
      color: CHANNEL_COLORS[channel.key],
      count: channel.orderCount,
      countLabel: channel.orderCount === 1 ? 'paid order' : 'paid orders',
    }))

  return (
    <section
      className="space-y-4"
      aria-label="Payment collection breakdown"
    >
      {rows.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Payment currency">
          {rows.map((row) => (
            <button
              key={row.currency}
              type="button"
              aria-pressed={row.currency === selected.currency}
              onClick={() => onCurrencyChange(row.currency)}
              className={`min-h-8 rounded-lg border px-3 font-mono text-[11.5px] font-semibold transition-colors ${
                row.currency === selected.currency
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-paper-pure text-ink hover:border-ink'
              }`}
            >
              {row.currency}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <PaymentDonutChart
          total={breakdown.total}
          currency={breakdown.currency}
          segments={chartSegments}
          showLegend={false}
          className="shrink-0"
        />

        <dl className="w-full min-w-0 flex-1 divide-y divide-line-soft border-y border-line-soft sm:border-y-0">
          <SummaryRow
            label="Total Collected"
            amount={breakdown.total}
            currency={breakdown.currency}
            orderCount={breakdown.orderCount}
            share="100%"
            emphasis
          />
          <SummaryRow
            label="Online Shop Collected"
            amount={online.amount}
            currency={breakdown.currency}
            orderCount={online.orderCount}
            share={online.share}
          />
          <SummaryRow
            label="Physical Store POS Collected"
            amount={pos.amount}
            currency={breakdown.currency}
            orderCount={pos.orderCount}
            share={pos.share}
          />
        </dl>
      </div>

      <div className="space-y-4">
        <ChannelMethodGroup channel={online} currency={breakdown.currency} />
        <ChannelMethodGroup channel={pos} currency={breakdown.currency} />
      </div>

      <p className="border-t border-line-soft pt-3 text-[11.5px] leading-relaxed text-graphite">
        Includes successful online payments, completed COD collections, and
        confirmed POS payments. Pending, failed, expired and cancelled payments
        are excluded.
      </p>

      {!breakdown.reconciles && (
        <p className="text-[11.5px] font-medium text-warning">
          The channel totals do not exactly equal the server collected total.
          The server total is shown unchanged.
        </p>
      )}
    </section>
  )
}

function SummaryRow({
  label,
  amount,
  currency,
  orderCount,
  share,
  emphasis = false,
}: {
  label: string
  amount: string
  currency: string
  orderCount: number
  share?: string
  emphasis?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <dt className="min-w-0">
        <span
          className={`block ${
            emphasis
              ? 'text-[12.5px] font-semibold text-ink'
              : 'text-[12px] font-medium text-graphite'
          }`}
        >
          {label}
        </span>
        <span className="mt-0.5 block text-[10.5px] text-ash">
          {formatCount(orderCount)} {orderCount === 1 ? 'paid order' : 'paid orders'}
        </span>
      </dt>
      <dd className="shrink-0 text-right">
        <span
          className={`block font-mono tabular-nums ${
            emphasis
              ? 'text-[13px] font-semibold text-ink'
              : 'text-[12px] font-semibold text-ink'
          }`}
        >
          {formatMoney(amount, currency)}
        </span>
        {share !== undefined && (
          <span className="mt-0.5 block text-[10.5px] text-ash">{share}</span>
        )}
      </dd>
    </div>
  )
}

function ChannelMethodGroup({
  channel,
  currency,
}: {
  channel: CollectedBreakdownChannel
  currency: string
}) {
  const Icon = channel.key === 'pos' ? Store : ShoppingBag
  const isPos = channel.key === 'pos'

  return (
    <section aria-label={channel.label}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
          <span
            className={`grid size-6 place-items-center rounded-md ${
              isPos ? 'bg-success-soft text-success' : 'bg-info-soft text-info'
            }`}
          >
            <Icon size={12} strokeWidth={2} aria-hidden />
          </span>
          {channel.label}
        </h3>
        <span className="font-mono text-[11px] tabular-nums text-graphite">
          {formatMoney(channel.amount, currency)} · {formatCount(channel.orderCount)}{' '}
          {channel.orderCount === 1 ? 'order' : 'orders'}
        </span>
      </div>

      <ul className="mt-1.5 divide-y divide-line-soft border-t border-line-soft">
        {channel.methods.map((method) => (
          <MethodRow
            key={method.key}
            method={method}
            currency={currency}
          />
        ))}
      </ul>
    </section>
  )
}

function MethodRow({
  method,
  currency,
}: {
  method: CollectedBreakdownMethod
  currency: string
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-1.5">
      <span className="min-w-0">
        <span className="block text-[12px] text-ink">{method.label}</span>
        <span className="mt-0.5 block text-[10.5px] text-ash">
          {formatCount(method.orderCount)}{' '}
          {method.orderCount === 1 ? 'paid order' : 'paid orders'}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-mono text-[12px] font-semibold tabular-nums text-ink">
          {formatMoney(method.amount, currency)}
        </span>
        <span className="mt-0.5 block text-[10.5px] text-ash">
          {method.share}
        </span>
      </span>
    </li>
  )
}
