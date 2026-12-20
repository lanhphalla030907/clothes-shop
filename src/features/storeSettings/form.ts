import type {
  AdminStoreSettings,
  StoreAddress,
  StoreSocialLinks,
  UpdateStoreSettingsInput,
} from '@/types/api'

export interface StoreSettingsFormValues {
  storeName: string
  description: string
  contactEmail: string
  phoneNumber: string
  addressLine1: string
  addressLine2: string
  city: string
  stateProvince: string
  postalCode: string
  countryCode: string
  currency: string
  usdToKhrRate: string
  website: string
  facebook: string
  instagram: string
  tiktok: string
  x: string
  youtube: string
}

export type StoreSettingsField = keyof StoreSettingsFormValues
export type StoreSettingsFieldErrors = Partial<Record<StoreSettingsField, string>>

const PHONE_PATTERN = /^(?=(?:\D*\d){7,})\+?[0-9()\s.-]{7,30}$/
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const STORE_DISPLAY_CURRENCIES = ['USD', 'KHR'] as const
export const MIN_USD_TO_KHR_RATE = 0.01
export const MAX_USD_TO_KHR_RATE = 100000

const SOCIAL_FIELDS: ReadonlyArray<{
  field: keyof StoreSocialLinks
  label: string
}> = [
  { field: 'website', label: 'Website URL' },
  { field: 'facebook', label: 'Facebook URL' },
  { field: 'instagram', label: 'Instagram URL' },
  { field: 'tiktok', label: 'TikTok URL' },
  { field: 'x', label: 'X (Twitter) URL' },
  { field: 'youtube', label: 'YouTube URL' },
]

const trimToNull = (value: string): string | null => {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

const isValidHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export const EMPTY_STORE_SETTINGS_FORM: StoreSettingsFormValues = {
  storeName: '',
  description: '',
  contactEmail: '',
  phoneNumber: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  stateProvince: '',
  postalCode: '',
  countryCode: '',
  currency: 'USD',
  usdToKhrRate: '4100',
  website: '',
  facebook: '',
  instagram: '',
  tiktok: '',
  x: '',
  youtube: '',
}

export const toStoreSettingsFormValues = (
  settings: AdminStoreSettings,
): StoreSettingsFormValues => ({
  storeName: settings.storeName ?? '',
  description: settings.description ?? '',
  contactEmail: settings.contactEmail ?? '',
  phoneNumber: settings.phoneNumber ?? '',
  addressLine1: settings.address?.line1 ?? '',
  addressLine2: settings.address?.line2 ?? '',
  city: settings.address?.city ?? '',
  stateProvince: settings.address?.stateProvince ?? '',
  postalCode: settings.address?.postalCode ?? '',
  countryCode: settings.address?.countryCode ?? '',
  currency: settings.currency ?? 'USD',
  usdToKhrRate: settings.usdToKhrRate ?? '4100',
  website: settings.socialLinks?.website ?? '',
  facebook: settings.socialLinks?.facebook ?? '',
  instagram: settings.socialLinks?.instagram ?? '',
  tiktok: settings.socialLinks?.tiktok ?? '',
  x: settings.socialLinks?.x ?? '',
  youtube: settings.socialLinks?.youtube ?? '',
})

export const validateStoreSettingsForm = (
  values: StoreSettingsFormValues,
): StoreSettingsFieldErrors => {
  const errors: StoreSettingsFieldErrors = {}

  const storeName = values.storeName.trim()
  if (storeName.length === 0) {
    errors.storeName = 'Store name is required.'
  } else if (storeName.length > 120) {
    errors.storeName = 'Store name must be 120 characters or fewer.'
  }

  const description = values.description.trim()
  if (description.length > 1000) {
    errors.description = 'Description must be 1000 characters or fewer.'
  }

  const contactEmail = values.contactEmail.trim()
  if (contactEmail.length > 0) {
    if (contactEmail.length > 255) {
      errors.contactEmail = 'Contact email must be 255 characters or fewer.'
    } else if (!EMAIL_PATTERN.test(contactEmail)) {
      errors.contactEmail = 'Enter a valid email address.'
    }
  }

  const phoneNumber = values.phoneNumber.trim()
  if (phoneNumber.length > 0 && !PHONE_PATTERN.test(phoneNumber)) {
    errors.phoneNumber = 'Enter a valid phone number (7–30 characters, at least 7 digits).'
  }

  if (values.addressLine1.trim().length > 255) {
    errors.addressLine1 = 'Address line 1 must be 255 characters or fewer.'
  }
  if (values.addressLine2.trim().length > 255) {
    errors.addressLine2 = 'Address line 2 must be 255 characters or fewer.'
  }
  if (values.city.trim().length > 120) {
    errors.city = 'City must be 120 characters or fewer.'
  }
  if (values.stateProvince.trim().length > 120) {
    errors.stateProvince = 'State / province must be 120 characters or fewer.'
  }
  if (values.postalCode.trim().length > 20) {
    errors.postalCode = 'Postal code must be 20 characters or fewer.'
  }

  const countryCode = values.countryCode.trim().toUpperCase()
  if (countryCode.length > 0 && !COUNTRY_CODE_PATTERN.test(countryCode)) {
    errors.countryCode = 'Country code must be a 2-letter ISO code (e.g. KH or US).'
  }

  const currency = values.currency.trim().toUpperCase()
  if (!STORE_DISPLAY_CURRENCIES.includes(currency as (typeof STORE_DISPLAY_CURRENCIES)[number])) {
    errors.currency = 'Display currency must be USD or KHR.'
  }

  const rateRaw = values.usdToKhrRate.trim()
  const rate = Number(rateRaw)
  if (rateRaw === '' || !/^-?\d+(\.\d+)?$/.test(rateRaw) || !Number.isFinite(rate)) {
    errors.usdToKhrRate = 'Exchange rate is required and must be a valid number.'
  } else if (rate <= 0) {
    errors.usdToKhrRate = 'Exchange rate must be greater than 0.'
  } else if (rate < MIN_USD_TO_KHR_RATE || rate > MAX_USD_TO_KHR_RATE) {
    errors.usdToKhrRate = `Exchange rate must be between ${MIN_USD_TO_KHR_RATE} and ${MAX_USD_TO_KHR_RATE}.`
  } else if (!/^\d+(\.\d{1,2})?$/.test(rateRaw)) {
    errors.usdToKhrRate = 'Exchange rate may have at most 2 decimal places.'
  }

  for (const { field, label } of SOCIAL_FIELDS) {
    const raw = values[field].trim()
    if (raw.length === 0) continue
    if (raw.length > 2048) {
      errors[field] = `${label} must be 2048 characters or fewer.`
    } else if (!isValidHttpUrl(raw)) {
      errors[field] = `${label} must start with http:// or https://.`
    }
  }

  return errors
}

export const toUpdateStoreSettingsPayload = (
  values: StoreSettingsFormValues,
): UpdateStoreSettingsInput => {
  const addressEntries: StoreAddress = {
    line1: trimToNull(values.addressLine1),
    line2: trimToNull(values.addressLine2),
    city: trimToNull(values.city),
    stateProvince: trimToNull(values.stateProvince),
    postalCode: trimToNull(values.postalCode),
    countryCode: trimToNull(values.countryCode.toUpperCase()),
  }

  const hasAddress = Object.values(addressEntries).some((v) => v !== null)

  const socialEntries: StoreSocialLinks = {
    website: trimToNull(values.website),
    facebook: trimToNull(values.facebook),
    instagram: trimToNull(values.instagram),
    tiktok: trimToNull(values.tiktok),
    x: trimToNull(values.x),
    youtube: trimToNull(values.youtube),
  }

  const hasSocialLinks = Object.values(socialEntries).some((v) => v !== null)

  return {
    storeName: values.storeName.trim(),
    description: trimToNull(values.description),
    contactEmail: trimToNull(values.contactEmail),
    phoneNumber: trimToNull(values.phoneNumber),
    address: hasAddress ? addressEntries : null,
    currency: values.currency.trim().toUpperCase(),
    usdToKhrRate: Number(values.usdToKhrRate.trim()),
    socialLinks: hasSocialLinks ? socialEntries : null,
  }
}

export const isStoreSettingsFormDirty = (
  current: StoreSettingsFormValues,
  baseline: StoreSettingsFormValues,
): boolean =>
  (Object.keys(baseline) as StoreSettingsField[]).some(
    (key) => current[key] !== baseline[key],
  )
