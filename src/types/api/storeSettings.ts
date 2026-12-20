import type { ISODateTime } from './common'

/**
 * Store address sub-object returned and accepted by the store-settings API.
 * Mirrors `StoreAddress` / `StoreAddressDto` on the backend.
 */
export interface StoreAddress {
  line1?: string | null
  line2?: string | null
  city?: string | null
  stateProvince?: string | null
  postalCode?: string | null
  countryCode?: string | null
}

/**
 * Social and website links sub-object returned and accepted by the store-settings API.
 * Mirrors `StoreSocialLinks` / `StoreSocialLinksDto` on the backend.
 */
export interface StoreSocialLinks {
  website?: string | null
  facebook?: string | null
  instagram?: string | null
  tiktok?: string | null
  x?: string | null
  youtube?: string | null
}

/**
 * Public storefront projection from `GET /store-settings/public`.
 * Mirrors `PublicStoreSettingResponseDto`.
 */
export interface PublicStoreSettings {
  storeName: string
  storeLogoUrl: string
  description: string | null
  contactEmail: string | null
  phoneNumber: string | null
  address: StoreAddress | null
  /** Storefront display currency (USD or KHR). Base currency is USD. */
  currency: string
  /** Manual exchange rate: 1 USD = usdToKhrRate KHR. */
  usdToKhrRate: string
  socialLinks: StoreSocialLinks | null
}

/**
 * Full administrative store settings record from `GET /admin/store-settings`
 * and `PATCH /admin/store-settings`. Mirrors `StoreSettingResponseDto`.
 */
export interface AdminStoreSettings extends PublicStoreSettings {
  id: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

/**
 * Allowed partial update body for `PATCH /admin/store-settings`.
 * Logo upload/removal uses dedicated endpoints.
 */
export interface UpdateStoreSettingsInput {
  storeName?: string
  description?: string | null
  contactEmail?: string | null
  phoneNumber?: string | null
  address?: StoreAddress | null
  /** Storefront display currency (USD or KHR). Base currency remains USD. */
  currency?: string
  /** Manual exchange rate: 1 USD = usdToKhrRate KHR. */
  usdToKhrRate?: number
  socialLinks?: StoreSocialLinks | null
}
