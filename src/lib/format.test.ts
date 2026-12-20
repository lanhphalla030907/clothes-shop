import { describe, expect, it } from 'vitest'
import { formatMoney, formatPrice } from './format'

describe('format.ts (local/demo price formatting)', () => {
  it('formats demo prices with no decimals by default (legacy behavior)', () => {
    expect(formatPrice(1290)).toBe('$1,290')
  })

  it('formats API-like string money with currency-aware decimals', () => {
    expect(formatMoney('1290', 'USD')).toBe('$1,290.00')
  })

  it('formats KHR with zero decimals', () => {
    expect(formatPrice(490000, 'KHR')).toBe('KHR 490,000')
    expect(formatMoney('490000.00', 'KHR')).toBe('KHR 490,000')
  })

  it('falls back to USD when currency missing', () => {
    expect(formatPrice(10, '')).toBe('$10')
    expect(formatMoney('10', undefined as unknown as string)).toBe('$10.00')
  })
})
