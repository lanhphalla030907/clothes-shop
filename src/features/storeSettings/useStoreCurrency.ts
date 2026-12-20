import { DEFAULT_STORE_CURRENCY, DEFAULT_USD_TO_KHR_RATE } from './defaults'
import { useStoreSettings } from './useStoreSettings'
import { normalizeUsdToKhrRate, resolveStoreCurrency } from '@/lib/currency'

export interface StoreCurrencyConfig {
  /** Storefront display currency (USD or KHR). */
  currency: string
  /** Manual exchange rate: 1 USD = X KHR. */
  usdToKhrRate: number
}

/**
 * Current storefront/store currency from public store settings.
 *
 * Use this for LIVE/catalog/storefront pricing and new UI defaults that should
 * follow the store's configured currency. Do NOT use it for historical
 * transaction amounts (orders/payments/receipts/COD/finance records) — those
 * must render with the currency stored on the transaction record.
 */
export const useStoreCurrency = (): string => {
  const { settings } = useStoreSettings()
  return resolveStoreCurrency(settings.currency ?? DEFAULT_STORE_CURRENCY)
}

/**
 * Store currency + manual USD->KHR exchange-rate config for LIVE price display.
 *
 * Uses existing StoreSettingsProvider state (no extra API request) and updates
 * automatically when applySettings() is called.
 */
export const useStoreCurrencyConfig = (): StoreCurrencyConfig => {
  const { settings } = useStoreSettings()
  return {
    currency: resolveStoreCurrency(settings.currency ?? DEFAULT_STORE_CURRENCY),
    usdToKhrRate: normalizeUsdToKhrRate(settings.usdToKhrRate ?? DEFAULT_USD_TO_KHR_RATE),
  }
}
