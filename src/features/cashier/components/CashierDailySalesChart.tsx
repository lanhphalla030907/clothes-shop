import { useMemo } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '@/components/account/States'
import {
  formatCompactMoney,
  formatCount,
} from '@/features/finance/utils'
import { formatMoney } from '@/lib/money'
import type { CashierDailySale } from '@/types/api'
import { buildDailySeriesForCurrency } from '../reporting'

interface CashierDailySalesChartProps {
  dailySales: readonly CashierDailySale[]
  currency: string
  from: string
  to: string
}

interface TooltipPayloadItem {
  dataKey?: string
  value?: number
  payload?: {
    fullLabel: string
    amount: number
    transactionCount: number
  }
}

function DailyChartTooltip({
  active,
  payload,
  currency,
}: {
  active?: boolean
  payload?: readonly TooltipPayloadItem[]
  currency: string
}) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0]?.payload
  if (!point) return null

  return (
    <div className="rounded-xl border border-line bg-paper-pure p-3 shadow-raised">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite">
        {point.fullLabel}
      </p>
      <dl className="mt-2 space-y-1 text-[12px]">
        <div className="flex items-center justify-between gap-5">
          <dt className="flex items-center gap-1.5 text-graphite">
            <span className="size-2 rounded-full bg-[#2d5f8a]" aria-hidden />
            <span>Sales ({currency})</span>
          </dt>
          <dd className="font-mono font-semibold text-ink tabular-nums">
            {formatMoney(point.amount.toFixed(2), currency)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-5">
          <dt className="flex items-center gap-1.5 text-graphite">
            <span className="size-2 rounded-full bg-[#2e7d52]" aria-hidden />
            <span>Transactions</span>
          </dt>
          <dd className="font-mono font-semibold text-ink tabular-nums">
            {formatCount(point.transactionCount)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

export function CashierDailySalesChart({
  dailySales,
  currency,
  from,
  to,
}: CashierDailySalesChartProps) {
  const series = useMemo(
    () => buildDailySeriesForCurrency(dailySales, currency, from, to),
    [dailySales, currency, from, to],
  )

  const hasActivity = series.some((point) => point.transactionCount > 0)

  const totals = useMemo(() => {
    let amount = 0
    let transactions = 0
    for (const p of series) {
      amount += p.amount
      transactions += p.transactionCount
    }
    return { amount, transactions }
  }, [series])

  if (!hasActivity) {
    return (
      <EmptyState
        align="left"
        eyebrow="No sales activity"
        title={`No ${currency} POS sales in this window`}
        description="Completed POS transactions for the selected currency will appear here by business day."
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-6 border-b border-line-soft pb-3">
        <div>
          <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-graphite">
            Period Total ({currency})
          </span>
          <span className="font-mono text-base font-bold text-ink tabular-nums">
            {formatMoney(totals.amount.toFixed(2), currency)}
          </span>
        </div>
        <div className="h-7 w-px bg-line-soft" aria-hidden />
        <div>
          <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-graphite">
            Transactions
          </span>
          <span className="font-mono text-base font-bold text-ink tabular-nums">
            {formatCount(totals.transactions)}
          </span>
        </div>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={series}
            margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeece8" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#6b6b6b' }}
              tickLine={false}
              axisLine={{ stroke: '#e3e1dc' }}
              minTickGap={16}
            />
            <YAxis
              yAxisId="money"
              tickFormatter={(value: number) => formatCompactMoney(value, currency)}
              tick={{ fontSize: 11, fill: '#6b6b6b' }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <YAxis
              yAxisId="count"
              orientation="right"
              allowDecimals={false}
              tickFormatter={(value: number) => formatCount(value)}
              tick={{ fontSize: 11, fill: '#6b6b6b' }}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Tooltip content={<DailyChartTooltip currency={currency} />} />
            <Bar
              yAxisId="money"
              dataKey="amount"
              name={`Sales (${currency})`}
              fill="#2d5f8a"
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
              isAnimationActive={false}
            />
            <Line
              yAxisId="count"
              type="monotone"
              dataKey="transactionCount"
              name="Transactions"
              stroke="#2e7d52"
              strokeWidth={2}
              dot={{ r: 3, fill: '#2e7d52' }}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
