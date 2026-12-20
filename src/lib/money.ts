import { DEFAULT_STORE_CURRENCY } from '@/features/storeSettings/defaults'
import {
  convertUsdBaseAmount,
  getCurrencyFractionDigits,
  normalizeCurrencyCode,
} from '@/lib/currency'
import type { MoneyString } from '@/types/api'

/**
 * Formatting for amounts that came from the API.
 *
 * The API sends a decimal string and the currency with the record. Formatting
 * respects the currency's minor-unit policy (e.g. KHR is zero-decimal in this
 * project) and never converts amounts.
 *
 * Transaction/historical amounts must be formatted with the record currency.
 * Live/storefront USD-base amounts should use formatUsdBaseMoney().
 */

const formatterCache = new Map<string, Intl.NumberFormat>()

const formatterFor = (currency: string): Intl.NumberFormat => {
  const code = normalizeCurrencyCode(currency)
  const fractionDigits = getCurrencyFractionDigits(code)
  const cacheKey = `${code}:${fractionDigits}`
  const cached = formatterCache.get(cacheKey)
  if (cached) return cached

  const created = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })

  formatterCache.set(cacheKey, created)
  return created
}

/** Falls back to the raw code + amount if the currency is not one ICU knows. */
const fallback = (amount: string | number, currency: string): string =>
  `${normalizeCurrencyCode(currency)} ${amount}`

/**
 * Renders an API/record amount as-is (NO CONVERSION).
 *
 * Use for historical transactions: orders/payments/receipts/COD/finance records.
 *
 * @param amount   the exact string the server sent
 * @param currency ISO 4217 code from the same payload; defaults to store default (USD)
 */
export const formatMoney = (
  amount: MoneyString,
  currency: string = DEFAULT_STORE_CURRENCY,
): string => {
  const code = normalizeCurrencyCode(currency)
  const value = Number(amount)
  if (!Number.isFinite(value)) return fallback(amount, code)

  try {
    return formatterFor(code).format(value)
  } catch {
    return fallback(amount, code)
  }
}

/**
 * Formats a USD-base live/storefront amount for the selected display currency.
 *
 * - USD display: formats the USD amount (no conversion).
 * - KHR display: converts using 1 USD = usdToKhrRate KHR, rounds to whole riel, formats as KHR.
 *
 * Use ONLY for live USD-base prices (catalog/cart). Never for historical records.
 */
export const formatUsdBaseMoney = (
  usdAmount: MoneyString | number,
  displayCurrency: string = DEFAULT_STORE_CURRENCY,
  usdToKhrRate?: unknown,
): string => {
  const code = normalizeCurrencyCode(displayCurrency)
  const converted = convertUsdBaseAmount(usdAmount, code, usdToKhrRate)
  if (converted === null) return fallback(usdAmount, code)

  try {
    return formatterFor(code).format(converted)
  } catch {
    return fallback(converted, code)
  }
}

/**
 * The amount with no currency symbol — for a table column whose header already
 * says the currency.
 */
export const formatAmount = (
  amount: MoneyString,
  currency?: string | null,
): string => {
  const value = Number(amount)
  if (!Number.isFinite(value)) return amount
  const fractionDigits = currency ? getCurrencyFractionDigits(currency) : 2
  return value.toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
}

/** Sums server-sent amount strings without leaving string arithmetic. */
export const sumMoney = (amounts: readonly MoneyString[]): MoneyString =>
  amounts
    .reduce((total, amount) => total + (Number.isFinite(Number(amount)) ? Number(amount) : 0), 0)
    .toFixed(2)
