import { DEFAULT_STORE_CURRENCY, DEFAULT_USD_TO_KHR_RATE } from '@/features/storeSettings/defaults'

/**
 * Store/currency display policy.
 *
 * This module is the single frontend source for currency code normalization,
 * USD-base live-price conversion, and formatting rules.
 *
 * It does NOT perform arbitrary FX conversion and does NOT call external APIs.
 *
 * Rules:
 * - Base currency is USD (product/store prices are stored as USD base amounts).
 * - Store display currency may be USD or KHR.
 * - Exchange rate direction: 1 USD = X KHR (manual admin setting).
 * - Convert ONLY when display currency is KHR.
 * - Never convert values twice; only USD-base live-price helpers convert.
 * - Transaction/historical amounts must keep the currency+amount from the record.
 */

export const USD_CURRENCY = 'USD'
export const KHR_CURRENCY = 'KHR'

/** ISO 4217 codes with zero minor units as used by this project (KHR/riel). */
const ZERO_DECIMAL_CURRENCIES = new Set<string>([KHR_CURRENCY])

export const DEFAULT_USD_TO_KHR_RATE_NUMBER = 4100
export const MIN_USD_TO_KHR_RATE = 0.01
export const MAX_USD_TO_KHR_RATE = 100000

export const normalizeCurrencyCode = (
  currency?: string | null,
  fallback: string = DEFAULT_STORE_CURRENCY,
): string => {
  const trimmed = currency?.trim().toUpperCase()
  if (trimmed) return trimmed
  const fallbackTrimmed = fallback?.trim().toUpperCase()
  return fallbackTrimmed || USD_CURRENCY
}

export const getCurrencyFractionDigits = (currency?: string | null): number =>
  ZERO_DECIMAL_CURRENCIES.has(normalizeCurrencyCode(currency)) ? 0 : 2

export const isZeroDecimalCurrency = (currency?: string | null): boolean =>
  getCurrencyFractionDigits(currency) === 0

export const resolveStoreCurrency = (currency?: string | null): string =>
  normalizeCurrencyCode(currency, DEFAULT_STORE_CURRENCY)

export const normalizeUsdToKhrRate = (rate: unknown): number => {
  if (typeof rate === 'number') {
    return Number.isFinite(rate) && rate >= MIN_USD_TO_KHR_RATE && rate <= MAX_USD_TO_KHR_RATE
      ? rate
      : DEFAULT_USD_TO_KHR_RATE_NUMBER
  }
  if (typeof rate === 'string') {
    const trimmed = rate.trim()
    if (trimmed === '') return DEFAULT_USD_TO_KHR_RATE_NUMBER
    const n = Number(trimmed)
    return Number.isFinite(n) && n >= MIN_USD_TO_KHR_RATE && n <= MAX_USD_TO_KHR_RATE
      ? n
      : DEFAULT_USD_TO_KHR_RATE_NUMBER
  }
  return Number(DEFAULT_USD_TO_KHR_RATE) || DEFAULT_USD_TO_KHR_RATE_NUMBER
}

/**
 * Converts a USD-base amount to a display amount.
 *
 * - USD display: returns the original USD amount (no conversion).
 * - KHR display: multiplies by manual USD->KHR rate and rounds to nearest whole riel.
 *
 * Returns null for invalid amounts so callers can fall back safely.
 */
export const convertUsdBaseAmount = (
  usdAmount: string | number,
  displayCurrency?: string | null,
  usdToKhrRate?: unknown,
): number | null => {
  const amount = typeof usdAmount === 'number' ? usdAmount : Number(usdAmount)
  if (!Number.isFinite(amount)) return null

  const currency = normalizeCurrencyCode(displayCurrency, USD_CURRENCY)
  if (currency !== KHR_CURRENCY) {
    return amount
  }

  const rate = normalizeUsdToKhrRate(usdToKhrRate)
  // KHR has no minor units in this project; round consistently to whole riel.
  return Math.round(amount * rate)
}
