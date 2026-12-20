import { DEFAULT_STORE_CURRENCY } from '@/features/storeSettings/defaults'
import { getCurrencyFractionDigits, normalizeCurrencyCode } from '@/lib/currency'

/**
 * Formatting for local/demo numeric prices (e.g. public demo cart/checkout).
 *
 * For API money strings, prefer `@/lib/money`.
 * Transaction/historical amounts must use the currency from the record.
 */

const formatterCache = new Map<string, Intl.NumberFormat>()

const numberFormatter = (
  currency: string,
  fractionDigits: number,
): Intl.NumberFormat => {
  const key = `${currency}:${fractionDigits}`
  const cached = formatterCache.get(key)
  if (cached) return cached
  const created = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
  formatterCache.set(key, created)
  return created
}

/**
 * Formats a local/demo numeric price.
 * Preserves existing storefront demo behavior (no decimals) while supporting
 * explicit currency codes for future Stage B wiring.
 */
export const formatPrice = (
  value: number,
  currencyCode: string = DEFAULT_STORE_CURRENCY,
): string => {
  const code = normalizeCurrencyCode(currencyCode)
  // Preserve legacy demo-price formatting (no cents) across currencies.
  // KHR is also zero-decimal by policy.
  const fractionDigits = 0
  try {
    return numberFormatter(code, fractionDigits).format(value)
  } catch {
    return `${code} ${value}`
  }
}

/**
 * Formats a decimal/string amount with currency-aware minor units.
 * USD => 2 decimals, KHR => 0 decimals.
 */
export const formatMoney = (
  value: string,
  currencyCode: string = DEFAULT_STORE_CURRENCY,
): string => {
  const num = Number(value)
  const code = normalizeCurrencyCode(currencyCode)
  if (!Number.isFinite(num)) return `${code} ${value}`
  const fractionDigits = getCurrencyFractionDigits(code)
  try {
    return numberFormatter(code, fractionDigits).format(num)
  } catch {
    return `${code} ${value}`
  }
}

export const padIndex = (index: number): string => String(index + 1).padStart(2, '0')
