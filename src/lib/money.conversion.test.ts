import { describe, expect, it } from 'vitest'
import { convertUsdBaseAmount, normalizeUsdToKhrRate } from './currency'
import { formatUsdBaseMoney } from './money'

describe('USD-base live price conversion (no double conversion)', () => {
  it('USD display without conversion', () => {
    expect(formatUsdBaseMoney('10', 'USD', 4100)).toBe('$10.00')
    expect(formatUsdBaseMoney(10, 'USD', 4000)).toBe('$10.00')
  })

  it('KHR display uses manual rate 4100', () => {
    expect(formatUsdBaseMoney('10', 'USD', 4100)).toBe('$10.00')
    // 10 USD base * 4100 = 41,000 KHR, zero decimals
    expect(formatUsdBaseMoney('10', 'KHR', 4100)).toBe('KHR\u00A041,000')
  })

  it('KHR display uses manual rate 4000', () => {
    expect(formatUsdBaseMoney('10', 'KHR', 4000)).toBe('KHR\u00A040,000')
  })

  it('changing rate updates converted result', () => {
    const usdBase = '12.50'
    expect(formatUsdBaseMoney(usdBase, 'KHR', 4100)).toBe('KHR\u00A051,250')
    expect(formatUsdBaseMoney(usdBase, 'KHR', 4000)).toBe('KHR\u00A050,000')
  })

  it('KHR rounding uses whole riel (zero decimals)', () => {
    // 1.234 * 4100 = 5059.4 -> 5059
    expect(formatUsdBaseMoney('1.234', 'KHR', 4100)).toBe('KHR\u00A05,059')
    // 1.235 * 4100 = 5063.5 -> 5064 (Math.round half up)
    expect(formatUsdBaseMoney('1.235', 'KHR', 4100)).toBe('KHR\u00A05,064')
  })

  it('missing/invalid exchange rate falls back to default 4100', () => {
    expect(normalizeUsdToKhrRate(undefined)).toBe(4100)
    expect(normalizeUsdToKhrRate(null)).toBe(4100)
    expect(normalizeUsdToKhrRate('')).toBe(4100)
    expect(normalizeUsdToKhrRate('abc')).toBe(4100)
    expect(normalizeUsdToKhrRate(0)).toBe(4100)
    expect(normalizeUsdToKhrRate(-1)).toBe(4100)
    expect(normalizeUsdToKhrRate(NaN)).toBe(4100)
    expect(normalizeUsdToKhrRate(Infinity)).toBe(4100)
    expect(formatUsdBaseMoney('10', 'KHR', undefined)).toBe('KHR\u00A041,000')
    expect(formatUsdBaseMoney('10', 'KHR', 'oops')).toBe('KHR\u00A041,000')
  })

  it('does not convert when display currency is USD even if rate changes', () => {
    expect(formatUsdBaseMoney('10.00', 'USD', 4000)).toBe('$10.00')
    expect(formatUsdBaseMoney('10.00', 'USD', 9999)).toBe('$10.00')
  })

  it('never double converts: helper only converts USD-base input once', () => {
    const once = formatUsdBaseMoney('10', 'KHR', 4100)
    // calling again on already converted numeric-looking string would be wrong if used incorrectly,
    // but helper is defined as USD-base input. Ensure same USD-base input gives same result.
    const twiceSameInput = formatUsdBaseMoney('10', 'KHR', 4100)
    expect(once).toBe('KHR\u00A041,000')
    expect(twiceSameInput).toBe(once)
    // A converted KHR amount must not be fed back in; guard via API design: only use for USD-base values.
    expect(convertUsdBaseAmount(10, 'KHR', 4100)).toBe(41000)
  })
})
