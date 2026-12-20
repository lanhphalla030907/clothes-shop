import { describe, expect, it } from 'vitest'
import type { CollectedRevenueCurrency } from '@/types/api'
import {
  addCalendarDays,
  collectedRevenueBreakdown,
  emptyOrderStatusCounts,
  formatShare,
  granularityForRange,
  inclusiveDays,
  periodRange,
  reportingToday,
  sumOrderStatusCounts,
  toReportingEndTimestamp,
  toReportingStartTimestamp,
  validateReportingRange,
} from './reporting'

const collectedRow = (
  overrides: Partial<CollectedRevenueCurrency> = {},
): CollectedRevenueCurrency => ({
  currency: 'USD',
  totalCollected: '0.00',
  orderCount: 0,
  online: { collected: '0.00', orderCount: 0 },
  pos: { collected: '0.00', orderCount: 0 },
  paymentMethods: [],
  ...overrides,
})

describe('dashboard reporting helpers', () => {
  it('computes the reporting day in Asia/Phnom_Penh rather than local time', () => {
    expect(reportingToday(new Date('2026-11-13T04:00:00.000Z'))).toBe(
      '2026-11-13',
    )
    expect(reportingToday(new Date('2026-11-13T18:30:00.000Z'))).toBe(
      '2026-11-14',
    )
  })

  it('resolves presets to inclusive calendar windows', () => {
    expect(periodRange('today', '2026-11-13')).toEqual({
      from: '2026-11-13',
      to: '2026-11-13',
    })
    expect(periodRange('7d', '2026-11-13')).toEqual({
      from: '2026-11-07',
      to: '2026-11-13',
    })
    expect(periodRange('30d', '2026-11-13')).toEqual({
      from: '2026-10-15',
      to: '2026-11-13',
    })
    expect(periodRange('month', '2026-11-13')).toEqual({
      from: '2026-11-01',
      to: '2026-11-13',
    })
    expect(periodRange('all', '2026-11-13')).toEqual({
      from: '1970-01-01',
      to: '2026-11-13',
    })
  })

  it('adds days without letting local time shift the calendar date', () => {
    expect(addCalendarDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addCalendarDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('counts inclusive days and chooses a supported bucket size', () => {
    expect(inclusiveDays({ from: '2026-11-13', to: '2026-11-13' })).toBe(1)
    expect(
      inclusiveDays({ from: '2026-10-15', to: '2026-11-13' }),
    ).toBe(30)
    expect(granularityForRange({ from: '2026-11-01', to: '2026-11-30' })).toBe(
      'day',
    )
    expect(granularityForRange({ from: '2026-10-01', to: '2026-12-31' })).toBe(
      'week',
    )
    expect(granularityForRange({ from: '2025-01-01', to: '2026-01-01' })).toBe(
      'month',
    )
  })

  it('validates the date labels the finance API would also reject', () => {
    expect(validateReportingRange('2026-10-01', '2026-10-31')).toBeUndefined()
    expect(validateReportingRange('2026-02-30', '2026-10-31')).toMatch(
      /real calendar date/,
    )
    expect(validateReportingRange('2026-10-31', '2026-10-01')).toMatch(
      /on or before/,
    )
    expect(validateReportingRange('2025-01-01', '2026-11-13')).toMatch(
      /366 days/,
    )
  })

  it('uses monthly granularity for all-time to keep charts readable', () => {
    expect(
      granularityForRange({ from: '2020-01-01', to: '2026-11-13' }, 'all'),
    ).toBe('month')
  })

  it('turns a reporting day into exact Phnom Penh instants', () => {
    expect(toReportingStartTimestamp('2026-11-13')).toBe(
      '2026-11-12T17:00:00.000Z',
    )
    expect(toReportingEndTimestamp('2026-11-13')).toBe(
      '2026-11-13T16:59:59.999Z',
    )
  })

  it('groups every method under its own channel, including zero-value methods', () => {
    const breakdown = collectedRevenueBreakdown(
      collectedRow({
        totalCollected: '543.00',
        orderCount: 12,
        online: { collected: '483.00', orderCount: 9 },
        pos: { collected: '60.00', orderCount: 3 },
        paymentMethods: [
          {
            channel: 'ONLINE',
            method: 'ABA_PAYWAY',
            collected: '346.00',
            orderCount: 6,
          },
          {
            channel: 'ONLINE',
            method: 'COD',
            collected: '137.00',
            orderCount: 3,
          },
          {
            channel: 'POS',
            method: 'CASH',
            collected: '20.00',
            orderCount: 2,
          },
          {
            channel: 'POS',
            method: 'CARD_TERMINAL',
            collected: '40.00',
            orderCount: 1,
          },
        ],
      }),
    )

    expect(breakdown.total).toBe('543.00')
    expect(breakdown.totalValue).toBe(543)
    expect(breakdown.reconciles).toBe(true)
    expect(breakdown.channels.map((channel) => channel.label)).toEqual([
      'Online Shop',
      'Physical Store POS',
    ])
    expect(
      breakdown.channels[0].methods.map((method) => method.label),
    ).toEqual(['ABA PayWay', 'Cash on delivery'])
    expect(
      breakdown.channels[1].methods.map((method) => method.label),
    ).toEqual(['Cash', 'Card terminal', 'QR Code - ABA'])
    expect(breakdown.channels[0].methods[0].share).toBe('63.7%')
    expect(breakdown.channels[0].methods[1].share).toBe('25.2%')
    expect(breakdown.channels[1].methods[2].amount).toBe('0.00')
    expect(breakdown.channels[1].methods[2].orderCount).toBe(0)
  })

  it('classifies POS QR_CODE as POS QR Code - ABA, never as online ABA PayWay', () => {
    const breakdown = collectedRevenueBreakdown(
      collectedRow({
        totalCollected: '145.00',
        orderCount: 3,
        online: { collected: '100.00', orderCount: 1 },
        pos: { collected: '45.00', orderCount: 2 },
        paymentMethods: [
          {
            channel: 'ONLINE',
            method: 'ABA_PAYWAY',
            collected: '100.00',
            orderCount: 1,
          },
          {
            channel: 'POS',
            method: 'CASH',
            collected: '20.00',
            orderCount: 1,
          },
          {
            channel: 'POS',
            method: 'QR_CODE',
            collected: '25.00',
            orderCount: 1,
          },
        ],
      }),
    )

    const online = breakdown.channels[0]
    const pos = breakdown.channels[1]
    const qr = pos.methods.find((method) => method.method === 'QR_CODE')!

    expect(online.methods.map((method) => method.method)).not.toContain(
      'QR_CODE',
    )
    expect(online.methods[0].method).toBe('ABA_PAYWAY')
    expect(qr.label).toBe('QR Code - ABA')
    expect(qr.amount).toBe('25.00')
    expect(qr.orderCount).toBe(1)
    expect(pos.methods.map((method) => method.method)).toContain('CASH')
  })

  it('never substitutes a client sum for the backend collected total', () => {
    const breakdown = collectedRevenueBreakdown(
      collectedRow({
        totalCollected: '600.00',
        orderCount: 3,
        online: { collected: '100.00', orderCount: 1 },
        pos: { collected: '200.00', orderCount: 2 },
      }),
    )

    expect(breakdown.total).toBe('600.00')
    expect(breakdown.reconciles).toBe(false)
    expect(breakdown.channels.map((channel) => channel.value)).toEqual([
      100, 200,
    ])
    expect(breakdown.channels[0].share).toBe('16.7%')
  })

  it('returns zero-value rows when nothing has been collected', () => {
    const breakdown = collectedRevenueBreakdown(collectedRow())
    expect(breakdown.totalValue).toBe(0)
    expect(breakdown.channels).toHaveLength(2)
    expect(
      breakdown.channels.flatMap((channel) => channel.methods).every(
        (method) => method.value === 0,
      ),
    ).toBe(true)
    expect(formatShare(10, 0)).toBe('0%')
  })

  it('sums all lifecycle statuses from real counts', () => {
    const counts = emptyOrderStatusCounts()
    counts.PENDING = 2
    counts.DELIVERED = 6

    expect(sumOrderStatusCounts(counts)).toBe(8)
    expect(emptyOrderStatusCounts().CANCELLED).toBe(0)
  })
})
