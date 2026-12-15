import { useMemo, useState } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CHART_COLORS,
  formatOrdersAxisValue,
  formatOrdersTooltipValue,
  formatPeriodAxisLabel,
  formatPeriodTooltipLabel,
  formatRevenueAxisValue,
  formatRevenueTooltipValue,
} from '@/features/shared/charts/chartFormatters'
import {
  formatFinanceRange,
  granularityLabel,
} from '@/features/finance/utils'
import type {
  FinanceRangeResponse,
  FinanceTrendGranularity,
  RevenueTrendBucket,
} from '@/types/api'

interface SalesOrdersTrendChartProps {
  buckets: readonly RevenueTrendBucket[]
  currency: string
  granularity: FinanceTrendGranularity
  range: FinanceRangeResponse
  timezone: string
}

type SeriesKey = 'revenue' | 'profit' | 'orders'

interface ChartPoint {
  period: string
  label: string
  fullLabel: string
  revenue: number | null
  profit: number | null
  orders: number | null
}

/** API money strings are kept as-is; missing cost data stays missing. */
function finiteValue(value: number | string | null): number | null {
  if (value === null || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function SalesOrdersTrendChart({
  buckets,
  currency,
  granularity,
  range,
  timezone,
}: SalesOrdersTrendChartProps) {
  const [hidden, setHidden] = useState<Set<SeriesKey>>(() => new Set())

  const groupLabel = `Sales, profit and orders trend in ${currency}`
  const chartLabel = `${groupLabel}. Revenue and profit use a money axis; orders use a separate count axis. ${formatFinanceRange(range)} in ${timezone}, ${granularityLabel(granularity).toLowerCase()} buckets.`

  // Preserve original colors
  const revenueColor = CHART_COLORS.revenue
  const profitColor = CHART_COLORS.grossProfit
  const ordersColor = 'var(--color-finance-shipping)'

  const chartData = useMemo<ChartPoint[]>(
    () =>
      buckets.map((bucket) => ({
        period: bucket.period,
        label: formatPeriodAxisLabel(bucket.period, granularity),
        fullLabel: formatPeriodTooltipLabel(bucket.period, granularity),
        revenue: finiteValue(bucket.netRevenue),
        profit: finiteValue(bucket.grossProfit),
        orders: finiteValue(bucket.orderCount),
      })),
    [buckets, granularity],
  )

  // Executive totals
  const summary = useMemo(() => {
    let revenueSum = 0
    let profitSum = 0
    let profitCount = 0
    let ordersSum = 0

    for (const point of chartData) {
      if (point.revenue !== null) revenueSum += point.revenue
      if (point.profit !== null) {
        profitSum += point.profit
        profitCount += 1
      }
      if (point.orders !== null) ordersSum += point.orders
    }

    const aov = ordersSum > 0 ? revenueSum / ordersSum : null
    return {
      revenueSum,
      profitSum: profitCount > 0 ? profitSum : null,
      ordersSum,
      aov,
    }
  }, [chartData])

  if (chartData.length === 0) {
    return (
      <div className="space-y-4" role="group" aria-label={groupLabel}>
        <div className="flex h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/60">
          <p className="text-sm font-medium text-gray-500">
            No periods in this reporting window.
          </p>
          <p className="mt-1 text-xs text-gray-400">
            No data available for the selected period and currency.
          </p>
        </div>
        <div className="sr-only">
          <table>
            <caption>{groupLabel}</caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                <th scope="col">Net revenue</th>
                <th scope="col">Profit</th>
                <th scope="col">Orders</th>
              </tr>
            </thead>
            <tbody />
          </table>
        </div>
      </div>
    )
  }

  const profitAvailable = chartData.some(
    (point) => typeof point.profit === 'number',
  )
  const profitNote = !profitAvailable
    ? 'Profit is unavailable for this window because cost data is missing.'
    : buckets.some((bucket) => bucket.isProfitPartial)
      ? 'Profit uses known costs only and may be partial.'
      : 'Profit uses known costs only.'

  const moneyCell = (value: number | string | null): string => {
    const parsed = finiteValue(value)
    return parsed === null
      ? 'Not available'
      : formatRevenueTooltipValue(parsed, currency)
  }

  const maxRevenue = Math.max(
    1,
    ...chartData.map((p) => Math.max(p.revenue ?? 0, p.profit ?? 0)),
  )
  const maxOrders = Math.max(1, ...chartData.map((p) => p.orders ?? 0))

  const toggleSeries = (key: SeriesKey) => {
    setHidden((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const showRevenue = !hidden.has('revenue')
  const showProfit = !hidden.has('profit')
  const showOrders = !hidden.has('orders')

  return (
    <div className="space-y-5" role="group" aria-label={groupLabel}>
      {/* Top Summary Strip + Series Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-gray-400">
              Total Revenue
            </span>
            <span
              className="font-mono text-sm font-bold"
              style={{ color: revenueColor }}
            >
              {formatRevenueTooltipValue(summary.revenueSum, currency)}
            </span>
          </div>

          <div className="h-7 w-px bg-gray-100 hidden sm:block" />

          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-gray-400">
              Gross Profit
            </span>
            <span
              className="font-mono text-sm font-bold"
              style={{ color: profitColor }}
            >
              {summary.profitSum !== null
                ? formatRevenueTooltipValue(summary.profitSum, currency)
                : 'N/A'}
            </span>
          </div>

          <div className="h-7 w-px bg-gray-100 hidden sm:block" />

          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-gray-400">
              Orders / AOV
            </span>
            <span
              className="font-mono text-sm font-bold"
              style={{ color: ordersColor }}
            >
              {formatOrdersTooltipValue(summary.ordersSum)}
              {summary.aov !== null && (
                <span className="ml-1.5 text-xs font-medium text-gray-500">
                  ({formatRevenueTooltipValue(summary.aov, currency)})
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Interactive Toggle Legend */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Chart series toggles"
        >
          <button
            type="button"
            aria-pressed={showRevenue}
            onClick={() => toggleSeries('revenue')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
              showRevenue
                ? 'border-gray-900 bg-gray-900 text-white shadow-xs'
                : 'border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:text-gray-600'
            }`}
          >
            <span
              className="size-2 rounded-full"
              style={{
                backgroundColor: showRevenue ? revenueColor : '#D1D5DB',
              }}
            />
            Revenue
          </button>

          <button
            type="button"
            aria-pressed={showProfit}
            onClick={() => toggleSeries('profit')}
            disabled={!profitAvailable}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
              showProfit && profitAvailable
                ? 'border-gray-900 bg-gray-900 text-white shadow-xs'
                : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:text-gray-800'
            }`}
          >
            <span
              className="size-2 rounded-full"
              style={{
                backgroundColor:
                  showProfit && profitAvailable ? profitColor : '#D1D5DB',
              }}
            />
            Profit
          </button>

          <button
            type="button"
            aria-pressed={showOrders}
            onClick={() => toggleSeries('orders')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
              showOrders
                ? 'border-gray-900 bg-gray-900 text-white shadow-xs'
                : 'border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:text-gray-600'
            }`}
          >
            <span
              className="size-2 rounded-full"
              style={{
                backgroundColor: showOrders ? ordersColor : '#D1D5DB',
              }}
            />
            Orders
          </button>
        </div>
      </div>

      {/* Main Chart: Layered Smooth Area Chart */}
      <div role="img" aria-label={chartLabel} className="relative pt-2">
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart
            data={chartData}
            margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
          >
            <defs>
              {/* Revenue Area Gradient */}
              <linearGradient id="salesRevArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={revenueColor} stopOpacity={0.32} />
                <stop offset="100%" stopColor={revenueColor} stopOpacity={0.02} />
              </linearGradient>

              {/* Profit Area Gradient */}
              <linearGradient id="salesProfitArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={profitColor} stopOpacity={0.45} />
                <stop offset="100%" stopColor={profitColor} stopOpacity={0.04} />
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
              tick={{
                fill: '#6B7280',
                fontSize: 11,
                fontWeight: 500,
                fontFamily: 'var(--font-sans)',
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              minTickGap={28}
              interval="preserveStartEnd"
            />

            {/* Left Y-Axis: Money */}
            <YAxis
              yAxisId="left"
              tick={{
                fill: '#6B7280',
                fontSize: 11,
                fontWeight: 500,
                fontFamily: 'var(--font-sans)',
              }}
              tickFormatter={(value) =>
                formatRevenueAxisValue(Number(value), currency)
              }
              tickCount={5}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              width={56}
              domain={[0, Math.ceil(maxRevenue * 1.15)]}
            />

            {/* Right Y-Axis: Orders Count */}
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{
                fill: '#9CA3AF',
                fontSize: 11,
                fontWeight: 500,
                fontFamily: 'var(--font-sans)',
              }}
              tickFormatter={(value) => formatOrdersAxisValue(Number(value))}
              tickCount={5}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              width={40}
              domain={[0, Math.ceil(maxOrders * 1.25)]}
            />

            <Tooltip
              content={
                <SalesOrdersTooltip
                  currency={currency}
                  revenueColor={revenueColor}
                  profitColor={profitColor}
                  ordersColor={ordersColor}
                />
              }
              cursor={{
                fill: 'rgba(17, 24, 39, 0.035)',
                stroke: '#9CA3AF',
                strokeWidth: 1,
                strokeDasharray: '3 3',
              }}
              wrapperStyle={{ outline: 'none' }}
            />

            {/* 1. Revenue Smooth Area */}
            {showRevenue && (
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke={revenueColor}
                strokeWidth={2.4}
                strokeLinecap="round"
                fill="url(#salesRevArea)"
                fillOpacity={1}
                dot={false}
                activeDot={{
                  r: 5,
                  fill: revenueColor,
                  stroke: '#FFFFFF',
                  strokeWidth: 2.5,
                }}
                isAnimationActive
                animationDuration={350}
              />
            )}

            {/* 2. Profit Smooth Area (Layered) */}
            {showProfit && profitAvailable && (
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="profit"
                name="Profit"
                stroke={profitColor}
                strokeWidth={2}
                strokeLinecap="round"
                fill="url(#salesProfitArea)"
                fillOpacity={1}
                dot={false}
                activeDot={{
                  r: 4.5,
                  fill: profitColor,
                  stroke: '#FFFFFF',
                  strokeWidth: 2.5,
                }}
                connectNulls={false}
                isAnimationActive
                animationDuration={350}
              />
            )}

            {/* 3. Orders Dashed Line on Right Axis */}
            {showOrders && (
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="orders"
                name="Orders"
                stroke={ordersColor}
                strokeWidth={1.6}
                strokeDasharray="4 4"
                dot={false}
                activeDot={{
                  r: 4,
                  fill: ordersColor,
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
                isAnimationActive
                animationDuration={350}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Note */}
      <p className="text-[11px] leading-relaxed text-gray-400">
        {profitNote} Orders use a separate count axis on the right. Hover or
        focus a period to inspect exact values.
      </p>

      {/* Accessible Table */}
      <div className="sr-only">
        <table>
          <caption>{groupLabel}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Net revenue</th>
              <th scope="col">Profit (known cost)</th>
              <th scope="col">Orders</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((bucket) => (
              <tr key={bucket.period}>
                <th scope="row">
                  {formatPeriodTooltipLabel(bucket.period, granularity)}
                </th>
                <td>{moneyCell(bucket.netRevenue)}</td>
                <td>{moneyCell(bucket.grossProfit)}</td>
                <td>{formatOrdersTooltipValue(bucket.orderCount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ---------- Custom Modern Tooltip ---------- */

interface SalesOrdersTooltipProps {
  active?: boolean
  payload?: readonly {
    payload?: ChartPoint
  }[]
  currency: string
  revenueColor: string
  profitColor: string
  ordersColor: string
}

function SalesOrdersTooltip({
  active,
  payload,
  currency,
  revenueColor,
  profitColor,
  ordersColor,
}: SalesOrdersTooltipProps) {
  const datum = payload?.[0]?.payload
  if (!active || datum === undefined) return null

  const aov =
    datum.revenue !== null && datum.orders !== null && datum.orders > 0
      ? datum.revenue / datum.orders
      : null

  return (
    <div className="min-w-[240px] rounded-xl border border-gray-100 bg-white/95 p-4 shadow-xl backdrop-blur-md">
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
        {datum.fullLabel}
      </p>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs font-medium text-gray-600">
            <span
              className="size-2.5 rounded-sm"
              style={{ backgroundColor: revenueColor }}
            />
            Net Revenue
          </span>
          <span className="font-mono text-sm font-bold text-gray-900">
            {datum.revenue !== null
              ? formatRevenueTooltipValue(datum.revenue, currency)
              : 'N/A'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs font-medium text-gray-600">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: profitColor }}
            />
            Gross Profit
          </span>
          <span className="font-mono text-sm font-bold text-gray-900">
            {datum.profit !== null
              ? formatRevenueTooltipValue(datum.profit, currency)
              : 'Not available'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs font-medium text-gray-600">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: ordersColor }}
            />
            Orders
          </span>
          <span className="font-mono text-sm font-bold text-gray-900">
            {datum.orders !== null
              ? formatOrdersTooltipValue(datum.orders)
              : '0'}
          </span>
        </div>
      </div>

      {aov !== null && (
        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-[11px] font-medium text-gray-500">
          <span>Avg. Order Value</span>
          <span className="font-mono font-bold text-gray-900">
            {formatRevenueTooltipValue(aov, currency)}
          </span>
        </div>
      )}
    </div>
  )
}