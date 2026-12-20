import { describe, expect, it } from 'vitest'
import type { AdminStoreSettings } from '@/types/api'
import {
  EMPTY_STORE_SETTINGS_FORM,
  isStoreSettingsFormDirty,
  toStoreSettingsFormValues,
  toUpdateStoreSettingsPayload,
  validateStoreSettingsForm,
} from './form'

const sampleSettings: AdminStoreSettings = {
  id: 'default',
  storeName: 'LOMOR',
  storeLogoUrl: '/logo.png',
  description: 'Contemporary streetwear studio.',
  contactEmail: 'hello@lomor.studio',
  phoneNumber: '+855 12 345 678',
  address: {
    line1: '12 Street 240',
    line2: null,
    city: 'Phnom Penh',
    stateProvince: 'Phnom Penh',
    postalCode: '120207',
    countryCode: 'KH',
  },
  currency: 'USD',
  usdToKhrRate: '4100.00',
  socialLinks: {
    website: 'https://lomor.studio',
    facebook: null,
    instagram: 'https://instagram.com/lomor',
    tiktok: null,
    x: null,
    youtube: null,
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('storeSettings form helpers', () => {
  it('maps API settings into controlled form values and tracks dirty state', () => {
    const form = toStoreSettingsFormValues(sampleSettings)
    expect(form.storeName).toBe('LOMOR')
    expect(form.addressLine1).toBe('12 Street 240')
    expect(form.addressLine2).toBe('')
    expect(form.instagram).toBe('https://instagram.com/lomor')
    expect(isStoreSettingsFormDirty(form, form)).toBe(false)
    expect(isStoreSettingsFormDirty({ ...form, storeName: 'LOMOR Flagship' }, form)).toBe(true)
  })

  it('validates required storeName, email, phone, countryCode, and http(s) social URLs', () => {
    const errors = validateStoreSettingsForm({
      ...EMPTY_STORE_SETTINGS_FORM,
      storeName: '   ',
      contactEmail: 'not-an-email',
      phoneNumber: '123',
      countryCode: 'USA',
      website: 'javascript:alert(1)',
      instagram: 'instagram.com/lomor',
    })

    expect(errors.storeName).toBeDefined()
    expect(errors.contactEmail).toBeDefined()
    expect(errors.phoneNumber).toBeDefined()
    expect(errors.countryCode).toBeDefined()
    expect(errors.website).toBeDefined()
    expect(errors.instagram).toBeDefined()
  })

  it('accepts valid values and includes display currency + exchange rate (omits logo fields)', () => {
    const values = {
      ...toStoreSettingsFormValues(sampleSettings),
      storeName: '  LOMOR Atelier  ',
      contactEmail: '  studio@lomor.test  ',
      countryCode: 'kh',
    }
    expect(validateStoreSettingsForm(values)).toEqual({})

    const payload = toUpdateStoreSettingsPayload(values)
    expect(payload).toEqual({
      storeName: 'LOMOR Atelier',
      description: 'Contemporary streetwear studio.',
      contactEmail: 'studio@lomor.test',
      phoneNumber: '+855 12 345 678',
      address: {
        line1: '12 Street 240',
        line2: null,
        city: 'Phnom Penh',
        stateProvince: 'Phnom Penh',
        postalCode: '120207',
        countryCode: 'KH',
      },
      currency: 'USD',
      usdToKhrRate: 4100,
      socialLinks: {
        website: 'https://lomor.studio',
        facebook: null,
        instagram: 'https://instagram.com/lomor',
        tiktok: null,
        x: null,
        youtube: null,
      },
    })
    expect('storeLogoUrl' in payload).toBe(false)
  })

  it('validates exchange rate (1 USD = X KHR) as positive decimal', () => {
    const base = toStoreSettingsFormValues(sampleSettings)
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '4000' }).usdToKhrRate).toBeUndefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '4050.25' }).usdToKhrRate).toBeUndefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '0.01' }).usdToKhrRate).toBeUndefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '100000' }).usdToKhrRate).toBeUndefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '0' }).usdToKhrRate).toBeDefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '-1' }).usdToKhrRate).toBeDefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '0.001' }).usdToKhrRate).toBeDefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '100001' }).usdToKhrRate).toBeDefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '4000.123' }).usdToKhrRate).toBeDefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '1e3' }).usdToKhrRate).toBeDefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: 'abc' }).usdToKhrRate).toBeDefined()
    expect(validateStoreSettingsForm({ ...base, usdToKhrRate: '' }).usdToKhrRate).toBeDefined()
  })

  it('serializes cleared nullable fields, empty address, and empty socialLinks as null', () => {
    const payload = toUpdateStoreSettingsPayload({
      ...EMPTY_STORE_SETTINGS_FORM,
      storeName: 'LOMOR',
      phoneNumber: '   ',
      contactEmail: '   ',
    })

    expect(payload).toEqual({
      storeName: 'LOMOR',
      description: null,
      contactEmail: null,
      phoneNumber: null,
      address: null,
      currency: 'USD',
      usdToKhrRate: 4100,
      socialLinks: null,
    })
  })
})
