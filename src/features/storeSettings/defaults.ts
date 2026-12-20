import type { PublicStoreSettings, StoreAddress } from '@/types/api'

export const DEFAULT_STORE_NAME = 'LOMOR'
export const DEFAULT_STORE_LOGO_URL = '/logo.png'
export const DEFAULT_STORE_CURRENCY = 'USD'
export const DEFAULT_USD_TO_KHR_RATE = '4100'

export const DEFAULT_PUBLIC_STORE_SETTINGS: PublicStoreSettings = {
  storeName: DEFAULT_STORE_NAME,
  storeLogoUrl: DEFAULT_STORE_LOGO_URL,
  description: null,
  contactEmail: null,
  phoneNumber: null,
  address: null,
  currency: DEFAULT_STORE_CURRENCY,
  usdToKhrRate: DEFAULT_USD_TO_KHR_RATE,
  socialLinks: null,
}

export const resolveStoreName = (name?: string | null): string => {
  const trimmed = name?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_STORE_NAME
}

export const resolveStoreLogoUrl = (logoUrl?: string | null): string => {
  const trimmed = logoUrl?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_STORE_LOGO_URL
}

/**
 * Ensures any externally configured URL uses `http:` or `https:` so `javascript:`
 * or malformed strings never become clickable storefront links.
 */
export const safeExternalUrl = (raw?: string | null): string | null => {
  const trimmed = raw?.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}

export const formatStoreAddress = (address?: StoreAddress | null): string | null => {
  if (!address) return null
  const parts = [
    address.line1?.trim(),
    address.line2?.trim(),
    address.city?.trim(),
    address.stateProvince?.trim(),
    address.postalCode?.trim(),
    address.countryCode?.trim()?.toUpperCase(),
  ].filter((part): part is string => Boolean(part && part.length > 0))

  return parts.length > 0 ? parts.join(', ') : null
}

const normalizeUsdToKhrRate = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return String(value)
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed !== '') {
      const n = Number(trimmed)
      if (Number.isFinite(n) && n > 0) return trimmed
    }
  }
  return DEFAULT_USD_TO_KHR_RATE
}

export const normalizePublicStoreSettings = (
  raw?: Partial<PublicStoreSettings> | null,
): PublicStoreSettings => ({
  storeName: resolveStoreName(raw?.storeName),
  storeLogoUrl: resolveStoreLogoUrl(raw?.storeLogoUrl),
  description: raw?.description?.trim() ? raw.description.trim() : null,
  contactEmail: raw?.contactEmail?.trim() ? raw.contactEmail.trim() : null,
  phoneNumber: raw?.phoneNumber?.trim() ? raw.phoneNumber.trim() : null,
  address: raw?.address ?? null,
  currency: raw?.currency?.trim() || DEFAULT_STORE_CURRENCY,
  usdToKhrRate: normalizeUsdToKhrRate((raw as { usdToKhrRate?: unknown } | null)?.usdToKhrRate),
  socialLinks: raw?.socialLinks ?? null,
})
