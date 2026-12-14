import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMoney } from '@/lib/money'
import {
  formatCompactMoney,
  formatCount,
  formatPeriodFullLabel,
  formatPeriodLabel,
  granularityLabel,
} from '../utils'
import { CHART_COLORS } from '@/features/shared/charts/chartFormatters'
import type {
  CollectedRevenueTrendBucket,
  FinanceTrendGranularity,
} from '@/types/api'

type SeriesKey = 'total' | 'online' | 'pos'

interface SeriesConfig {
  key: SeriesKey
  label: string
  color: string
}

const SERIES: readonly SeriesConfig[] = [
  { key: 'total', label: 'Total collected', color: CHART_COLORS.grossSales },
  { key: 'online', label: 'Online shop', color: CHART_COLORS.online },
  { key: 'pos', label: 'Physical store POS', color: CHART_COLORS.cod },
]

const PRIMARY_SERIES: SeriesKey = 'total'

interface ChartDatum {
  period: string
  label: string
  fullLabel: string
  orderCount: number
  onlineOrderCount: number
  posOrderCount: number
  [key: string]: string | number
}

interface CollectedRevenueTrendChartProps {
  buckets: readonly CollectedRevenueTrendBucket[]
  currency: string
  granularity: FinanceTrendGranularity
  height?: number
  className?: string
}

const toFiniteNumber = (value: string): number =>
  Number.isFinite(Number(value)) ? Number(value) : 0

export function CollectedRevenueTrendChart({
  buckets,
  currency,
  granularity,
  height = 320,
  className = '',
}: CollectedRevenueTrendChartProps) {
  const [hidden, setHidden] = useState<Set<SeriesKey>>(() => new Set())

  const chartData = useMemo<ChartDatum[]>(
    () =>
      buckets.map((bucket) => ({
        period: bucket.period,
        label: formatPeriodLabel(bucket.period, granularity),
        fullLabel: formatPeriodFullLabel(bucket.period, granularity),
        orderCount: bucket.orderCount,
        onlineOrderCount: bucket.onlineOrderCount,
        posOrderCount: bucket.posOrderCount,
        total: toFiniteNumber(bucket.totalCollected),
        online: toFiniteNumber(bucket.onlineCollected),
        pos: toFiniteNumber(bucket.posCollected),
        totalFormatted: formatMoney(bucket.totalCollected, currency),
        onlineFormatted: formatMoney(bucket.onlineCollected, currency),
        posFormatted: formatMoney(bucket.posCollected, currency),
      })),
    [buckets, currency, granularity],
  )

  if (buckets.length === 0) {
    return (
      <div className="flex h-[320px] items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50">
        <p className="text-sm font-medium text-gray-500">
          No periods in this reporting window.
        </p>
      </div>
    )
  }

  const visibleSeries = SERIES.filter((series) => !hidden.has(series.key))
  const values = visibleSeries.flatMap((series) =>
    chartData.map((point) => point[series.key] as number),
  )
  const max = values.length > 0 ? Math.max(1, ...values) : 1

  const toggleSeries = (key: SeriesKey) => {
    setHidden((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {/* Modern Legend / Toggles */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Collected revenue trend series"
      >
        {SERIES.map((series) => {
          const isHidden = hidden.has(series.key)
          return (
            <button
              key={series.key}
              type="button"
              aria-pressed={!isHidden}
              onClick={() => toggleSeries(series.key)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                isHidden
                  ? 'border-gray-200 bg-gray-50 text-gray-400 hover:border-gray-300 hover:text-gray-600'
                  : 'border-gray-900 bg-gray-900 text-white shadow-sm'
              }`}
            >
              <span
                className={`size-2 rounded-full transition-colors ${
                  isHidden ? 'bg-gray-300' : 'bg-white'
                }`}
                style={{ backgroundColor: isHidden ? undefined : series.color }}
              />
              {series.label}
            </button>
          )
        })}
      </div>

      {/* Chart Container */}
      <div
        role="img"
        aria-label={`${granularityLabel(granularity)} collected revenue trend in ${currency}.`}
        className="relative"
      >
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 10, bottom: 0, left: 0 }}
          >
            <defs>
              <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.grossSales} stopOpacity={0.25} />
                <stop offset="95%" stopColor={CHART_COLORS.grossSales} stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              vertical={false}
              stroke="#E5E7EB"
              strokeWidth={1}
              strokeDasharray="3 3"
            />

            <XAxis
              dataKey="label"
              tick={{
                fill: '#6B7280',
                fontSize: 11,
                fontFamily: 'var(--font-sans)',
                fontWeight: 500,
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              minTickGap={32}
              interval="preserveStartEnd"
            />

            <YAxis
              tick={{
                fill: '#6B7280',
                fontSize: 11,
                fontFamily: 'var(--font-sans)',
                fontWeight: 500,
              }}
              tickFormatter={(value) =>
                formatCompactMoney(Number(value), currency)
              }
              tickCount={4}
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              width={60}
              domain={[0, max]}
              padding={{ top: 10 }}
            />

            <Tooltip
              content={<CollectedRevenueTooltip />}
              cursor={{
                stroke: '#9CA3AF',
                strokeOpacity: 0.5,
                strokeWidth: 1.5,
                strokeDasharray: '4 4',
              }}
              wrapperStyle={{ outline: 'none' }}
            />

            {visibleSeries.map((series) => {
              const isPrimary = series.key === PRIMARY_SERIES
              return (
                <Area
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  name={series.label}
                  stroke={series.color}
                  strokeWidth={isPrimary ? 2.5 : 1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill={isPrimary ? 'url(#colorTotal)' : 'transparent'}
                  fillOpacity={1}
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: series.color,
                    stroke: '#ffffff',
                    strokeWidth: 2.5,
                  }}
                  isAnimationActive
                  animationDuration={400}
                  animationEasing="ease-out"
                />
              )
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Accessible Table (Hidden visually) */}
      <div className="sr-only">
        <table>
          <caption>{`Collected revenue trend table in ${currency}`}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Online collected</th>
              <th scope="col">POS collected</th>
              <th scope="col">Total collected</th>
              <th scope="col">Orders</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((bucket) => (
              <tr key={bucket.period}>
                <th scope="row">
                  {formatPeriodFullLabel(bucket.period, granularity)}
                </th>
                <td>{formatMoney(bucket.onlineCollected, currency)}</td>
                <td>{formatMoney(bucket.posCollected, currency)}</td>
                <td>{formatMoney(bucket.totalCollected, currency)}</td>
                <td>{formatCount(bucket.orderCount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ---------- Custom Tooltip ---------- */

interface TooltipDatum extends ChartDatum {
  totalFormatted: string
  onlineFormatted: string
  posFormatted: string
}

interface CollectedRevenueTooltipProps {
  active?: boolean
  payload?: readonly { payload?: TooltipDatum }[]
}

function CollectedRevenueTooltip({
  active,
  payload,
}: CollectedRevenueTooltipProps) {
  const datum = payload?.[0]?.payload
  if (!active || datum === undefined) return null

  return (
    <div className="min-w-[240px] rounded-xl border border-gray-100 bg-white/95 p-4 shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
        {datum.fullLabel}
      </p>
      
      <div className="space-y-2.5">
        {SERIES.map((series) => (
          <div key={series.key} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span 
                className="size-2.5 rounded-full" 
                style={{ backgroundColor: series.color }} 
              />
              <span className="text-sm font-medium text-gray-600">
                {series.label}
              </span>
            </div>
            <span className="font-mono text-sm font-semibold text-gray-900">
              {datum[`${series.key}Formatted`] as string}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-medium text-gray-500">
        <span>Total Orders</span>
        <span className="font-mono text-gray-900 font-bold">
          {formatCount(datum.orderCount)}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between text-[11px] text-gray-400">
        <span>Online / POS</span>
        <span className="font-mono">
          {formatCount(datum.onlineOrderCount)} / {formatCount(datum.posOrderCount)}
        </span>
      </div>
    </div>
  )
}