import { useMemo } from 'react'
import { ShoppingBag, Store, Wallet } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { EmptyState } from '@/components/account/States'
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
  online: 'var(--color-finance-net, #3B82F6)',
  pos: 'var(--color-finance-shipping, #6366F1)',
}

interface DonutSlice {
  key: string
  label: string
  value: number
  amount: string
  share: string
  color: string
  count: number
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

  const chartSegments: DonutSlice[] = useMemo(
    () =>
      breakdown.channels
        .filter((channel) => channel.value > 0)
        .map((channel) => ({
          key: channel.key,
          label: channel.label,
          value: channel.value,
          amount: channel.amount,
          share: channel.share,
          color: CHANNEL_COLORS[channel.key],
          count: channel.orderCount,
        })),
    [breakdown.channels],
  )

  // Fallback slice if total is 0 so the donut ring still renders cleanly
  const hasData = chartSegments.length > 0
  const totalNumeric = Number(breakdown.total) || 0

  return (
    <section
      className="space-y-5"
      aria-label="Payment collection breakdown"
    >
      {/* Multi-currency selector */}
      {rows.length > 1 && (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Payment currency"
        >
          {rows.map((row) => (
            <button
              key={row.currency}
              type="button"
              aria-pressed={row.currency === selected.currency}
              onClick={() => onCurrencyChange(row.currency)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold transition-all ${
                row.currency === selected.currency
                  ? 'border-gray-900 bg-gray-900 text-white shadow-xs'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900'
              }`}
            >
              {row.currency}
            </button>
          ))}
        </div>
      )}

      {/* Main Donut + Summary Card */}
      <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-5">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          {/* Custom Recharts Donut */}
          <div className="relative size-[168px] shrink-0">
            {hasData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartSegments}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={78}
                    paddingAngle={3}
                    cornerRadius={6}
                    stroke="none"
                    isAnimationActive
                    animationDuration={400}
                  >
                    {chartSegments.map((slice) => (
                      <Cell
                        key={slice.key}
                        fill={slice.color}
                        className="outline-none transition-opacity hover:opacity-85"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <DonutTooltip
                        currency={breakdown.currency}
                      />
                    }
                    wrapperStyle={{ outline: 'none' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex size-full items-center justify-center rounded-full border-[16px] border-gray-200/70">
                <Wallet size={22} className="text-gray-300" />
              </div>
            )}

            {/* Center KPI */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Collected
              </span>
              <span className="mt-0.5 max-w-[96px] truncate font-mono text-sm font-bold text-gray-900">
                {formatMoney(breakdown.total, breakdown.currency)}
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-gray-400">
                {formatCount(breakdown.orderCount)}{' '}
                {breakdown.orderCount === 1 ? 'order' : 'orders'}
              </span>
            </div>
          </div>

          {/* Channel Breakdown List */}
          <dl className="w-full min-w-0 flex-1 space-y-3">
            <SummaryRow
              label="Total Collected"
              amount={breakdown.total}
              currency={breakdown.currency}
              orderCount={breakdown.orderCount}
              share="100%"
              color="#111827"
              emphasis
            />
            <SummaryRow
              label="Online Shop"
              amount={online.amount}
              currency={breakdown.currency}
              orderCount={online.orderCount}
              share={online.share}
              color={CHANNEL_COLORS.online}
            />
            <SummaryRow
              label="Physical Store POS"
              amount={pos.amount}
              currency={breakdown.currency}
              orderCount={pos.orderCount}
              share={pos.share}
              color={CHANNEL_COLORS.pos}
            />
          </dl>
        </div>

        {/* Visual Share Progress Bar */}
        {hasData && totalNumeric > 0 && (
          <div className="mt-5 space-y-1.5">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-200/70">
              {online.value > 0 && (
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${(online.value / totalNumeric) * 100}%`,
                    backgroundColor: CHANNEL_COLORS.online,
                  }}
                  title={`Online: ${online.share}`}
                />
              )}
              {pos.value > 0 && (
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${(pos.value / totalNumeric) * 100}%`,
                    backgroundColor: CHANNEL_COLORS.pos,
                  }}
                  title={`POS: ${pos.share}`}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Detailed Method Groups */}
      <div className="space-y-4">
        <ChannelMethodGroup channel={online} currency={breakdown.currency} />
        <ChannelMethodGroup channel={pos} currency={breakdown.currency} />
      </div>

      <p className="border-t border-gray-100 pt-3 text-[11px] leading-relaxed text-gray-400">
        Includes successful online payments, completed COD collections, and
        confirmed POS payments. Pending, failed, expired and cancelled payments
        are excluded.
      </p>

      {!breakdown.reconciles && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] font-medium text-amber-800">
          The channel totals do not exactly equal the server collected total.
          The server total is shown unchanged.
        </p>
      )}
    </section>
  )
}

/* ---------- Summary Row ---------- */

function SummaryRow({
  label,
  amount,
  currency,
  orderCount,
  share,
  color,
  emphasis = false,
}: {
  label: string
  amount: string
  currency: string
  orderCount: number
  share?: string
  color: string
  emphasis?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
        emphasis
          ? 'border border-gray-200/80 bg-white shadow-xs'
          : 'bg-transparent hover:bg-white/70'
      }`}
    >
      <dt className="flex min-w-0 items-center gap-2.5">
        <span
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span className="min-w-0">
          <span
            className={`block truncate ${
              emphasis
                ? 'text-xs font-bold text-gray-900'
                : 'text-xs font-semibold text-gray-700'
            }`}
          >
            {label}
          </span>
          <span className="mt-0.5 block text-[10.5px] text-gray-400">
            {formatCount(orderCount)}{' '}
            {orderCount === 1 ? 'paid order' : 'paid orders'}
          </span>
        </span>
      </dt>

      <dd className="shrink-0 text-right">
        <span
          className={`block font-mono tabular-nums ${
            emphasis
              ? 'text-sm font-bold text-gray-900'
              : 'text-xs font-bold text-gray-900'
          }`}
        >
          {formatMoney(amount, currency)}
        </span>
        {share !== undefined && (
          <span className="mt-0.5 block font-mono text-[10.5px] font-medium text-gray-400">
            {share}
          </span>
        )}
      </dd>
    </div>
  )
}

/* ---------- Channel Method Group ---------- */

function ChannelMethodGroup({
  channel,
  currency,
}: {
  channel: CollectedBreakdownChannel
  currency: string
}) {
  const Icon = channel.key === 'pos' ? Store : ShoppingBag
  const isPos = channel.key === 'pos'
  const accentColor = CHANNEL_COLORS[channel.key]

  return (
    <section
      aria-label={channel.label}
      className="rounded-2xl border border-gray-100 bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <h3 className="flex items-center gap-2 text-xs font-bold text-gray-900">
          <span
            className={`grid size-7 place-items-center rounded-lg ${
              isPos
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-blue-50 text-blue-600'
            }`}
          >
            <Icon size={14} strokeWidth={2.2} aria-hidden />
          </span>
          {channel.label}
        </h3>
        <span className="font-mono text-xs font-bold tabular-nums text-gray-900">
          {formatMoney(channel.amount, currency)}
          <span className="ml-1.5 font-normal text-gray-400">
            · {formatCount(channel.orderCount)}{' '}
            {channel.orderCount === 1 ? 'order' : 'orders'}
          </span>
        </span>
      </div>

      <ul className="divide-y divide-gray-50">
        {channel.methods.map((method) => (
          <MethodRow
            key={method.key}
            method={method}
            currency={currency}
            accentColor={accentColor}
          />
        ))}
      </ul>
    </section>
  )
}

function MethodRow({
  method,
  currency,
  accentColor,
}: {
  method: CollectedBreakdownMethod
  currency: string
  accentColor: string
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
      <span className="flex min-w-0 items-center gap-2">
        <span
          className="size-1.5 shrink-0 rounded-full opacity-60"
          style={{ backgroundColor: accentColor }}
        />
        <span className="min-w-0">
          <span className="block truncate text-xs font-medium text-gray-700">
            {method.label}
          </span>
          <span className="mt-0.5 block text-[10.5px] text-gray-400">
            {formatCount(method.orderCount)}{' '}
            {method.orderCount === 1 ? 'paid order' : 'paid orders'}
          </span>
        </span>
      </span>

      <span className="shrink-0 text-right">
        <span className="block font-mono text-xs font-bold tabular-nums text-gray-900">
          {formatMoney(method.amount, currency)}
        </span>
        <span className="mt-0.5 block font-mono text-[10.5px] text-gray-400">
          {method.share}
        </span>
      </span>
    </li>
  )
}

/* ---------- Custom Donut Tooltip ---------- */

function DonutTooltip({
  active,
  payload,
  currency,
}: {
  active?: boolean
  payload?: readonly {
    payload?: DonutSlice
  }[]
  currency: string
}) {
  const slice = payload?.[0]?.payload
  if (!active || slice === undefined) return null

  return (
    <div className="rounded-xl border border-gray-100 bg-white/95 px-3 py-2.5 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2">
        <span
          className="size-2.5 rounded-full"
          style={{ backgroundColor: slice.color }}
        />
        <span className="text-xs font-bold text-gray-900">{slice.label}</span>
      </div>
      <p className="mt-1 font-mono text-sm font-bold text-gray-900">
        {formatMoney(slice.amount, currency)}
      </p>
      <p className="mt-0.5 text-[10.5px] text-gray-400">
        {slice.share} · {formatCount(slice.count)}{' '}
        {slice.count === 1 ? 'order' : 'orders'}
      </p>
    </div>
  )
}