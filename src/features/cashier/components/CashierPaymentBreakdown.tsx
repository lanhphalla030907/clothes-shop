import { useMemo } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { EmptyState } from '@/components/account/States'
import { formatCount } from '@/features/finance/utils'
import { formatMoney } from '@/lib/money'
import type { CashierMethodTotals } from '@/types/api'
import {
  CASHIER_METHOD_COLORS,
  cashierPaymentMethodLabel,
} from '../reporting'

interface CashierPaymentBreakdownProps {
  methods: readonly CashierMethodTotals[]
  currency: string
}

interface BreakdownSlice {
  method: string
  label: string
  value: number
  amount: string
  count: number
  share: string
  color: string
}

function BreakdownTooltip({
  active,
  payload,
  currency,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: BreakdownSlice }>
  currency: string
}) {
  if (!active || !payload || payload.length === 0) return null
  const slice = payload[0]?.payload
  if (!slice) return null

  return (
    <div className="rounded-xl border border-line bg-paper-pure p-3 shadow-raised">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-graphite">
        {slice.label}
      </p>
      <p className="mt-1 font-mono text-[13px] font-bold text-ink tabular-nums">
        {formatMoney(slice.amount, currency)}
      </p>
      <p className="mt-0.5 text-[11px] text-graphite">
        {formatCount(slice.count)} {slice.count === 1 ? 'sale' : 'sales'} · {slice.share}
      </p>
    </div>
  )
}

export function CashierPaymentBreakdown({
  methods,
  currency,
}: CashierPaymentBreakdownProps) {
  const { slices, totalAmount, totalCount } = useMemo(() => {
    const forCurrency = methods.filter((m) => m.currency === currency)
    const numericTotal = forCurrency.reduce(
      (sum, m) => sum + (Number(m.amount) || 0),
      0,
    )
    const countTotal = forCurrency.reduce((sum, m) => sum + m.count, 0)

    const items: BreakdownSlice[] = forCurrency.map((m) => {
      const value = Number(m.amount) || 0
      const pct = numericTotal > 0 ? (value / numericTotal) * 100 : 0
      return {
        method: m.method,
        label: cashierPaymentMethodLabel(m.method),
        value,
        amount: m.amount,
        count: m.count,
        share: `${pct.toFixed(1)}%`,
        color: CASHIER_METHOD_COLORS[m.method] ?? '#6b6b6b',
      }
    })

    return {
      slices: items,
      totalAmount: numericTotal.toFixed(2),
      totalCount: countTotal,
    }
  }, [methods, currency])

  if (slices.length === 0) {
    return (
      <EmptyState
        align="left"
        eyebrow="Payment mix"
        title={`No ${currency} payments in this period`}
        description="Cash, ABA QR, and card terminal totals appear here separately by currency."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative size-[164px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={54}
                outerRadius={76}
                paddingAngle={2}
                stroke="var(--color-paper-pure)"
                strokeWidth={2}
                isAnimationActive={false}
              >
                {slices.map((slice) => (
                  <Cell key={slice.method} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip content={<BreakdownTooltip currency={currency} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-graphite">
              {currency}
            </span>
            <span className="mt-0.5 max-w-[96px] truncate font-mono text-[12.5px] font-bold text-ink tabular-nums">
              {formatMoney(totalAmount, currency)}
            </span>
            <span className="mt-0.5 text-[10px] text-graphite">
              {formatCount(totalCount)} sales
            </span>
          </div>
        </div>

        <dl className="w-full min-w-0 flex-1 divide-y divide-line-soft">
          {slices.map((slice) => (
            <div
              key={slice.method}
              className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <dt className="flex min-w-0 items-start gap-2">
                <span
                  aria-hidden
                  className="mt-1.5 size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-ink">
                    {slice.label}
                  </span>
                  <span className="block text-[11px] text-graphite">
                    {formatCount(slice.count)} {slice.count === 1 ? 'txn' : 'txns'}
                  </span>
                </span>
              </dt>
              <dd className="shrink-0 text-right">
                <span className="block font-mono text-[13px] font-semibold text-ink tabular-nums">
                  {formatMoney(slice.amount, currency)}
                </span>
                <span className="block text-[11px] text-graphite tabular-nums">
                  {slice.share}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
