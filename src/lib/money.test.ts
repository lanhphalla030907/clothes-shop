import { describe, expect, it } from 'vitest'
import { formatAmount, formatMoney, sumMoney } from './money'

describe('money formatting (shared currency foundation)', () => {
  it('formats USD with two decimals', () => {
    expect(formatMoney('1290', 'USD')).toBe('$1,290.00')
    expect(formatMoney('12.5', 'USD')).toBe('$12.50')
  })

  it('formats KHR as zero-decimal currency (no conversion)', () => {
    expect(formatMoney('490000', 'KHR')).toBe('KHR 490,000')
    expect(formatMoney('1290.00', 'KHR')).toBe('KHR 1,290')
  })

  it('normalizes currency codes and supports explicit overrides', () => {
    expect(formatMoney('1000', 'usd')).toBe('$1,000.00')
    expect(formatMoney('1000', ' khr ')).toBe('KHR 1,000')
  })

  it('falls back to USD when currency is missing', () => {
    expect(formatMoney('10')).toBe('$10.00')
    expect(formatMoney('10', undefined as unknown as string)).toBe('$10.00')
    expect(formatMoney('10', '')).toBe('$10.00')
  })

  it('returns safe fallback for invalid amounts/currencies', () => {
    expect(formatMoney('not-a-number', 'USD')).toBe('USD not-a-number')
    expect(formatMoney('10', 'ZZZ').startsWith('ZZZ')).toBe(true)
  })

  it('formats plain amounts with currency-aware fraction digits', () => {
    expect(formatAmount('1290.00')).toBe('1,290.00')
    expect(formatAmount('1290.00', 'USD')).toBe('1,290.00')
    expect(formatAmount('1290.00', 'KHR')).toBe('1,290')
  })

  it('sums money strings as fixed two-decimal string', () => {
    expect(sumMoney(['1.20', '2.30'])).toBe('3.50')
  })
})
