import {
  collectedMethodLabel,
  formatCalendarLabel,
  isCalendarDate,
  validateFinanceDateRange,
} from '@/features/finance/utils'
import type { FinanceTrendGranularity } from '@/types/api'
import type {
  AdminOrderSummary,
  CollectedRevenueChannel,
  CollectedRevenueCurrency,
  CollectedRevenueMethod,
  MoneyString,
  OrderStatus,
} from '@/types/api'

/**
 * Reporting helpers for the store overview.
 *
 * The dashboard uses the same reporting timezone, calendar labels and 366-day
 * limit as the finance API, so a period chosen here means exactly the same thing
 * on every panel. Amounts are never added across currencies: multi-currency
 * totals are rendered as separate lines, never combined.
 */

export const REPORTING_TIMEZONE = 'Asia/Phnom_Penh'

/** `Asia/Phnom_Penh` is a fixed UTC+7 offset with no daylight saving. */
const REPORTING_UTC_OFFSET_MS = 7 * 60 * 60 * 1000
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000

export type DashboardPeriodPreset = 'today' | '7d' | '30d' | '90d' | 'month' | 'year' | 'custom' | 'all'

export type ReportingRange = {
  /** Inclusive calendar date, `YYYY-MM-DD`, in the reporting timezone. */
  from: string
  /** Inclusive calendar date, `YYYY-MM-DD`, in the reporting timezone. */
  to: string
}

export const DASHBOARD_PERIOD_PRESETS: ReadonlyArray<{
  value: Exclude<DashboardPeriodPreset, 'custom'>
  label: string
}> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
  { value: 'all', label: 'All time' },
]

export const DEFAULT_DASHBOARD_PERIOD: Exclude<
  DashboardPeriodPreset,
  'custom'
> = '30d'

export const isDashboardPeriodPreset = (
  value: string | null,
): value is DashboardPeriodPreset =>
  value === 'today' ||
  value === '7d' ||
  value === '30d' ||
  value === '90d' ||
  value === 'month' ||
  value === 'year' ||
  value === 'custom' ||
  value === 'all'

/** Today's calendar date in the reporting timezone, as the finance API defines it. */
export const reportingToday = (now: Date = new Date()): string =>
  new Date(now.getTime() + REPORTING_UTC_OFFSET_MS)
    .toISOString()
    .slice(0, 10)

/** Adds whole calendar days to a `YYYY-MM-DD` label without using local time. */
export const addCalendarDays = (value: string, days: number): string => {
  const [year, month, day] = value.split('-').map(Number) as [
    number,
    number,
    number,
  ]
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return date.toISOString().slice(0, 10)
}

/** Resolves a preset to the inclusive calendar window it describes. */
export const periodRange = (
  preset: Exclude<DashboardPeriodPreset, 'custom'>,
  today: string,
): ReportingRange => {
  switch (preset) {
    case 'today':
      return { from: today, to: today }
    case '7d':
      return { from: addCalendarDays(today, -6), to: today }
    case '30d':
      return { from: addCalendarDays(today, -29), to: today }
    case '90d':
      return { from: addCalendarDays(today, -89), to: today }
    case 'month':
      return { from: `${today.slice(0, 7)}-01`, to: today }
    case 'year':
      return { from: `${today.slice(0, 4)}-01-01`, to: today }
    case 'all':
      // Placeholder start; backend resolves real start from recorded business activity.
      return { from: '1970-01-01', to: today }
    default:
      return { from: addCalendarDays(today, -29), to: today }
  }
}

/** Inclusive day count, used only to choose a chart bucket size. */
export const inclusiveDays = (range: ReportingRange): number => {
  const from = new Date(`${range.from}T00:00:00.000Z`).getTime()
  const to = new Date(`${range.to}T00:00:00.000Z`).getTime()
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 1
  return Math.floor((to - from) / MILLISECONDS_PER_DAY) + 1
}

/**
 * A bucket size the finance API supports.
 *
 * Short windows stay daily; a long custom range is grouped so the chart keeps a
 * readable number of points. The API still owns the actual bucket boundaries.
 */
export const granularityForRange = (
  range: ReportingRange,
  preset?: DashboardPeriodPreset,
): FinanceTrendGranularity => {
  if (preset === 'all') return 'month'
  const days = inclusiveDays(range)
  if (days <= 31) return 'day'
  if (days <= 120) return 'week'
  return 'month'
}

/** A range is only applied when both dates are real and within the API limit. */
export const validateReportingRange = (
  from: string,
  to: string,
): string | undefined => {
  if (!isCalendarDate(from)) return 'Start date must be a real calendar date.'
  if (!isCalendarDate(to)) return 'End date must be a real calendar date.'
  return validateFinanceDateRange(from, to)
}

/** Start of a reporting day as an ISO instant, for `createdFrom`. */
export const toReportingStartTimestamp = (date: string): string =>
  new Date(`${date}T00:00:00.000+07:00`).toISOString()

/** End of a reporting day as an ISO instant, for `createdTo`. */
export const toReportingEndTimestamp = (date: string): string =>
  new Date(`${date}T23:59:59.999+07:00`).toISOString()

export const formatReportingRange = (
  range: ReportingRange,
  preset?: DashboardPeriodPreset,
): string =>
  preset === 'all'
    ? `All time (through ${formatCalendarLabel(range.to)})`
    : `${formatCalendarLabel(range.from)} – ${formatCalendarLabel(range.to)}`

/** A percentage of a collected total, never a share of a client-computed sum. */
export const formatShare = (part: number, total: number): string => {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return '0%'
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(part / total)
}

const parseMoney = (amount: MoneyString | null | undefined): number => {
  const value = Number(amount)
  return Number.isFinite(value) ? value : 0
}

export type CollectedBreakdownMethod = {
  key: string
  method: CollectedRevenueMethod
  label: string
  amount: MoneyString
  value: number
  share: string
  orderCount: number
}

export type CollectedBreakdownChannel = {
  key: 'online' | 'pos'
  channel: CollectedRevenueChannel
  label: string
  amount: MoneyString
  value: number
  share: string
  orderCount: number
  methods: CollectedBreakdownMethod[]
}

export type CollectedRevenueBreakdown = {
  currency: string
  total: MoneyString
  totalValue: number
  orderCount: number
  channels: CollectedBreakdownChannel[]
  /**
   * True when the backend's collected total equals the two channel totals.
   * The dashboard never substitutes a client sum for the server total.
   */
  reconciles: boolean
}

/**
 * The persisted methods that belong to each sales channel.
 *
 * The order is fixed so every dashboard render shows the same rows, including
 * methods with no qualifying transaction in the selected window. A POS QR
 * payment is only ever looked up under `POS`/`QR_CODE`; it can never be read as
 * the online `ABA_PAYWAY` method. Labels come from the shared finance helpers so
 * the dashboard and the collected-revenue page never drift apart.
 */
const ONLINE_METHODS: readonly CollectedRevenueMethod[] = [
  'ABA_PAYWAY',
  'COD',
]

const POS_METHODS: readonly CollectedRevenueMethod[] = [
  'CASH',
  'CARD_TERMINAL',
  'QR_CODE',
]

const ZERO_MONEY: MoneyString = '0.00'

/**
 * Payment collection as the collected-revenue endpoint measures it.
 *
 * The server owns the qualifying set and the total: this helper only groups the
 * methods it returned, adds zero-value rows for the methods that did not move
 * money, and calculates display shares against the server total. It never sums
 * payments to replace `totalCollected`, and it never relabels POS money as an
 * online method.
 */
export const collectedRevenueBreakdown = (
  row: CollectedRevenueCurrency,
): CollectedRevenueBreakdown => {
  const totalValue = parseMoney(row.totalCollected)
  const methodsByKey = new Map(
    row.paymentMethods.map((method) => [
      `${method.channel}:${method.method}`,
      method,
    ]),
  )

  const channel = (
    key: CollectedBreakdownChannel['key'],
    label: string,
    collected: MoneyString,
    orderCount: number,
    channelName: CollectedRevenueChannel,
    definitions: readonly CollectedRevenueMethod[],
  ): CollectedBreakdownChannel => {
    const value = parseMoney(collected)

    return {
      key,
      channel: channelName,
      label,
      amount: collected,
      value,
      share: formatShare(value, totalValue),
      orderCount,
      methods: definitions.map((method) => {
        const persisted = methodsByKey.get(`${channelName}:${method}`)
        const amount = persisted?.collected ?? ZERO_MONEY
        const methodValue = parseMoney(amount)

        return {
          key: `${key}-${method}`,
          method,
          label: collectedMethodLabel(method),
          amount,
          value: methodValue,
          share: formatShare(methodValue, totalValue),
          orderCount: persisted?.orderCount ?? 0,
        }
      }),
    }
  }

  const online = channel(
    'online',
    'Online Shop',
    row.online.collected,
    row.online.orderCount,
    'ONLINE',
    ONLINE_METHODS,
  )
  const pos = channel(
    'pos',
    'Physical Store POS',
    row.pos.collected,
    row.pos.orderCount,
    'POS',
    POS_METHODS,
  )

  return {
    currency: row.currency,
    total: row.totalCollected,
    totalValue,
    orderCount: row.orderCount,
    channels: [online, pos],
    reconciles: Math.abs(online.value + pos.value - totalValue) < 0.005,
  }
}

export const emptyOrderStatusCounts = (): Record<OrderStatus, number> => ({
  PENDING: 0,
  CONFIRMED: 0,
  PROCESSING: 0,
  SHIPPED: 0,
  DELIVERED: 0,
  CANCELLED: 0,
})

export const sumOrderStatusCounts = (
  counts: Record<OrderStatus, number>,
): number =>
  Object.values(counts).reduce((total, count) => total + count, 0)

export const orderCustomerName = (order: AdminOrderSummary): string =>
  `${order.customer.firstName} ${order.customer.lastName}`.trim() ||
  order.customer.email
