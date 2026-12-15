import { useId, useMemo, useState } from 'react'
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
  formatCompactMoney,
  formatCount,
  formatPeriodFullLabel,
  formatPeriodLabel,
  granularityLabel,
} from '@/features/finance/utils'
import { formatMoney } from '@/lib/money'
import { CHART_COLORS } from './chartFormatters'
import type { FinanceTrendGranularity, RevenueTrendBucket } from '@/types/api'

type MetricKey =
  | 'grossSales'
  | 'productDiscounts'
  | 'netProductRevenue'
  | 'shippingRevenue'
  | 'cogs'
  | 'grossProfit'

interface MetricConfig {
  key: MetricKey
  label: string
  shortLabel: string
  color: string
  dash?: string
  defaultVisible: boolean
}

const METRICS: readonly MetricConfig[] = [
  {
    key: 'grossSales',
    label: 'Gross product sales',
    shortLabel: 'Gross Sales',
    color: CHART_COLORS.grossSales,
    defaultVisible: true,
  },
  {
    key: 'productDiscounts',
    label: 'Product discounts',
    shortLabel: 'Discounts',
    color: CHART_COLORS.productDiscounts,
    dash: '5 3',
    defaultVisible: true,
  },
  {
    key: 'netProductRevenue',
    label: 'Net product revenue',
    shortLabel: 'Net Revenue',
    color: CHART_COLORS.netProductRevenue,
    defaultVisible: true,
  },
  {
    key: 'shippingRevenue',
    label: 'Shipping revenue',
    shortLabel: 'Shipping',
    color: CHART_COLORS.shippingRevenue,
    dash: '7 3',
    defaultVisible: true,
  },
  {
    key: 'cogs',
    label: 'COGS',
    shortLabel: 'COGS',
    color: CHART_COLORS.cogs,
    dash: '2 3',
    defaultVisible: false,
  },
  {
    key: 'grossProfit',
    label: 'Known-cost gross profit',
    shortLabel: 'Gross Profit',
    color: CHART_COLORS.grossProfit,
    defaultVisible: false,
  },
]

const PRIMARY_METRIC: MetricKey = 'netProductRevenue'

interface ChartDatum {
  period: string
  label: string
  fullLabel: string
  [key: string]: string | number | null
}

interface FinanceRevenueTrendChartProps {
  buckets: readonly RevenueTrendBucket[]
  currency: string
  granularity: FinanceTrendGranularity
  height?: number
  className?: string
}

const toFiniteMoney = (value: string | null): number | null => {
  if (value === null || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function RevenueTrendChart({
  buckets,
  currency,
  granularity,
  height = 340,
  className = '',
}: FinanceRevenueTrendChartProps) {
  const gradientId = `rev-trend-${useId().replace(/:/g, '')}`
  const [hidden, setHidden] = useState<Set<MetricKey>>(
    () =>
      new Set(
        METRICS.filter((metric) => !metric.defaultVisible).map((metric) => metric.key),
      ),
  )

  const chartData = useMemo<ChartDatum[]>(
    () =>
      buckets.map((bucket) => {
        const point: ChartDatum = {
          period: bucket.period,
          label: formatPeriodLabel(bucket.period, granularity),
          fullLabel: formatPeriodFullLabel(bucket.period, granularity),
          orderCount: bucket.orderCount,
        }

        METRICS.forEach((metric) => {
          const amount = bucket[metric.key]
          point[metric.key] = toFiniteMoney(amount)
          point[`${metric.key}Formatted`] =
            amount === null ? 'Unknown' : formatMoney(amount, currency)
        })

        return point
      }),
    [buckets, currency, granularity],
  )

  if (buckets.length === 0) {
    return (
      <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/60">
        <p className="text-sm font-medium text-gray-500">
          No periods in this reporting window.
        </p>
      </div>
    )
  }

  const visibleMetrics = METRICS.filter((metric) => !hidden.has(metric.key))
  const renderableMetrics = visibleMetrics.filter((metric) =>
    chartData.some((point) => typeof point[metric.key] === 'number'),
  )

  const values = renderableMetrics.flatMap((metric) =>
    chartData
      .map((point) => point[metric.key])
      .filter((value): value is number => typeof value === 'number'),
  )
  const min = values.length > 0 ? Math.min(0, ...values) : 0
  const max = values.length > 0 ? Math.max(0, ...values) : 1
  const primaryMetric =
    renderableMetrics.find((metric) => metric.key === PRIMARY_METRIC) ??
    renderableMetrics[0]

  const toggleMetric = (key: MetricKey) => {
    setHidden((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Interactive Pill Toggles */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Revenue trend series"
      >
        {METRICS.map((metric) => {
          const isHidden = hidden.has(metric.key)
          return (
            <button
              key={metric.key}
              type="button"
              aria-pressed={!isHidden}
              onClick={() => toggleMetric(metric.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                isHidden
                  ? 'border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:text-gray-600'
                  : 'border-gray-900 bg-gray-900 text-white shadow-xs'
              }`}
            >
              <span
                className="size-2 rounded-full"
                style={{
                  backgroundColor: isHidden ? '#D1D5DB' : metric.color,
                }}
              />
              <span className={isHidden ? 'line-through' : ''}>
                {metric.shortLabel}
              </span>
            </button>
          )
        })}
      </div>

      {/* Main Chart */}
      <div
        role="img"
        aria-label={`${granularityLabel(granularity)} revenue trend in ${currency}. ${renderableMetrics.length} series displayed.`}
        className="relative pt-1"
      >
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart
            data={chartData}
            margin={{ top: 12, right: 8, bottom: 0, left: 0 }}
          >
            <defs>
              {primaryMetric && (
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={primaryMetric.color}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="60%"
                    stopColor={primaryMetric.color}
                    stopOpacity={0.08}
                  />
                  <stop
                    offset="100%"
                    stopColor={primaryMetric.color}
                    stopOpacity={0.0}
                  />
                </linearGradient>
              )}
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

            <YAxis
              tick={{
                fill: '#6B7280',
                fontSize: 11,
                fontWeight: 500,
                fontFamily: 'var(--font-sans)',
              }}
              tickFormatter={(value) =>
                formatCompactMoney(Number(value), currency)
              }
              tickCount={5}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              width={56}
              domain={[min, max]}
              padding={min < 0 ? { bottom: 10 } : { top: 10 }}
            />

            <Tooltip
              content={<RevenueTooltip metrics={renderableMetrics} />}
              cursor={{
                stroke: '#9CA3AF',
                strokeOpacity: 0.5,
                strokeWidth: 1,
                strokeDasharray: '3 3',
              }}
              wrapperStyle={{ outline: 'none' }}
            />

            {/* Primary metric gradient area underlay */}
            {primaryMetric && (
              <Area
                type="monotone"
                dataKey={primaryMetric.key}
                stroke="none"
                fill={`url(#${gradientId})`}
                connectNulls={false}
                isAnimationActive
                animationDuration={350}
                animationEasing="ease-out"
              />
            )}

            {/* Lines for all renderable metrics */}
            {renderableMetrics.map((metric) => {
              const isPrimary = metric.key === primaryMetric?.key
              return (
                <Line
                  key={metric.key}
                  type="monotone"
                  dataKey={metric.key}
                  name={metric.label}
                  stroke={metric.color}
                  strokeWidth={isPrimary ? 2.5 : 1.8}
                  strokeDasharray={metric.dash}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dot={false}
                  activeDot={{
                    r: isPrimary ? 5 : 4,
                    fill: metric.color,
                    stroke: '#FFFFFF',
                    strokeWidth: 2.5,
                  }}
                  connectNulls={false}
                  isAnimationActive
                  animationDuration={350}
                  animationEasing="ease-out"
                />
              )
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Accessible Table */}
      <div className="sr-only">
        <table>
          <caption>{`Revenue trend table in ${currency}`}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Orders</th>
              {METRICS.map((metric) => (
                <th key={metric.key} scope="col">
                  {metric.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {buckets.map((bucket) => (
              <tr key={bucket.period}>
                <th scope="row">
                  {formatPeriodFullLabel(bucket.period, granularity)}
                </th>
                <td>{formatCount(bucket.orderCount)}</td>
                {METRICS.map((metric) => {
                  const amount = bucket[metric.key]
                  return (
                    <td key={metric.key}>
                      {amount === null ? 'Unknown' : formatMoney(amount, currency)}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ---------- Swatch ---------- */

function LineSwatch({
  metric,
  muted,
}: {
  metric: MetricConfig
  muted: boolean
}) {
  return (
    <svg width="14" height="4" aria-hidden className="shrink-0">
      <line
        x1="0"
        y1="2"
        x2="14"
        y2="2"
        stroke={muted ? '#9CA3AF' : metric.color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={metric.dash}
        opacity={muted ? 0.4 : 1}
      />
    </svg>
  )
}

/* ---------- Custom Modern Tooltip ---------- */

interface RevenueTooltipProps {
  active?: boolean
  payload?: readonly { payload?: ChartDatum }[]
  metrics: readonly MetricConfig[]
}

function RevenueTooltip({ active, payload, metrics }: RevenueTooltipProps) {
  const datum = payload?.[0]?.payload
  if (!active || datum === undefined) return null

  const orderCount =
    typeof datum.orderCount === 'number' ? datum.orderCount : undefined

  return (
    <div className="min-w-[250px] rounded-xl border border-gray-100 bg-white/95 p-4 shadow-xl backdrop-blur-md">
      <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">
        {datum.fullLabel}
      </p>

      <dl className="space-y-2">
        {metrics.map((metric) => {
          const formatted = datum[`${metric.key}Formatted`] as string
          const isUnknown = formatted === 'Unknown'
          return (
            <div
              key={metric.key}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <dt className="flex min-w-0 items-center gap-2 font-medium text-gray-600">
                <LineSwatch metric={metric} muted={isUnknown} />
                <span className="truncate">{metric.label}</span>
              </dt>
              <dd
                className={`shrink-0 font-mono font-bold tabular-nums ${
                  isUnknown ? 'text-gray-400' : 'text-gray-900'
                }`}
              >
                {formatted}
              </dd>
            </div>
          )
        })}
      </dl>

      {orderCount !== undefined && (
        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-[11px] font-medium text-gray-400">
          <span>Orders</span>
          <span className="font-mono font-bold text-gray-900">
            {formatCount(orderCount)}
          </span>
        </div>
      )}
    </div>
  )
}