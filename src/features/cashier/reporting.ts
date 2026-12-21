import type {
  CashierCurrencyTotals,
  CashierDailySale,
  CashierMethodTotals,
  PosPaymentMethod,
} from '@/types/api'

export const CASHIER_TIMEZONE = 'Asia/Phnom_Penh'

export type CashierRangePreset = 'today' | '7d' | '14d' | '30d'

/** Calendar YYYY-MM-DD in the store's reporting timezone (Asia/Phnom_Penh). */
export function calendarDateInBusinessTz(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CASHIER_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  return `${year}-${month}-${day}`
}

export function addDaysCalendar(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const d = new Date(Date.UTC(year, (month || 1) - 1, day || 1))
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function resolvePresetRange(preset: CashierRangePreset): { from: string; to: string } {
  const today = calendarDateInBusinessTz()
  switch (preset) {
    case 'today':
      return { from: today, to: today }
    case '7d':
      return { from: addDaysCalendar(today, -6), to: today }
    case '14d':
      return { from: addDaysCalendar(today, -13), to: today }
    case '30d':
      return { from: addDaysCalendar(today, -29), to: today }
  }
}

export function formatBusinessCurrentDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: CASHIER_TIMEZONE,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function formatSaleDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    timeZone: CASHIER_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d)
}

export function formatShortDayLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  if (!year || !month || !day) return dateStr
  const d = new Date(Date.UTC(year, month - 1, day))
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(d)
}

export function formatFullDayLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  if (!year || !month || !day) return dateStr
  const d = new Date(Date.UTC(year, month - 1, day))
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d)
}

export function cashierPaymentMethodLabel(method: PosPaymentMethod | string): string {
  switch (method) {
    case 'CASH':
      return 'Cash'
    case 'CARD_TERMINAL':
      return 'Card terminal'
    case 'QR_CODE':
      return 'QR Code (ABA)'
    default:
      return method
  }
}

export const CASHIER_METHOD_COLORS: Record<string, string> = {
  CASH: '#0b0b0b',
  QR_CODE: '#2d5f8a',
  CARD_TERMINAL: '#2e7d52',
}

/** Ordered list of currencies present in the dataset, prioritizing USD then KHR. */
export function collectCurrencies(
  ...groups: Array<ReadonlyArray<{ currency: string }> | undefined>
): string[] {
  const set = new Set<string>()
  for (const group of groups) {
    if (!group) continue
    for (const item of group) {
      if (item.currency) set.add(item.currency)
    }
  }
  return [...set].sort((a, b) => {
    if (a === 'USD') return -1
    if (b === 'USD') return 1
    if (a === 'KHR') return -1
    if (b === 'KHR') return 1
    return a.localeCompare(b)
  })
}

/** Build a continuous day-by-day series for one currency (never combines currencies). */
export function buildDailySeriesForCurrency(
  dailySales: readonly CashierDailySale[],
  currency: string,
  from: string,
  to: string,
): Array<{
  date: string
  label: string
  fullLabel: string
  amount: number
  amountString: string
  transactionCount: number
}> {
  const byDate = new Map<string, CashierDailySale>()
  for (const row of dailySales) {
    if (row.currency === currency) {
      byDate.set(row.date, row)
    }
  }

  const points: Array<{
    date: string
    label: string
    fullLabel: string
    amount: number
    amountString: string
    transactionCount: number
  }> = []

  let cursor = from
  let guard = 0
  while (cursor <= to && guard < 370) {
    const match = byDate.get(cursor)
    const numeric = match ? Number(match.totalAmount) : 0
    points.push({
      date: cursor,
      label: formatShortDayLabel(cursor),
      fullLabel: formatFullDayLabel(cursor),
      amount: Number.isFinite(numeric) ? numeric : 0,
      amountString: match?.totalAmount ?? '0.00',
      transactionCount: match?.transactionCount ?? 0,
    })
    cursor = addDaysCalendar(cursor, 1)
    guard += 1
  }

  return points
}

export function sortCurrencyTotals(
  rows: readonly CashierCurrencyTotals[],
): CashierCurrencyTotals[] {
  return [...rows].sort((a, b) => {
    if (a.currency === 'USD') return -1
    if (b.currency === 'USD') return 1
    return a.currency.localeCompare(b.currency)
  })
}

export function filterMethodTotals(
  methods: readonly CashierMethodTotals[],
  targetMethod: PosPaymentMethod,
): CashierMethodTotals[] {
  return [...methods]
    .filter((m) => m.method === targetMethod)
    .sort((a, b) => {
      if (a.currency === 'USD') return -1
      if (b.currency === 'USD') return 1
      return a.currency.localeCompare(b.currency)
    })
}
