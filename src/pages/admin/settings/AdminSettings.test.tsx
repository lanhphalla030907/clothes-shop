import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { ApiError } from '@/lib/api/errors'
import type { AdminStoreSettings } from '@/types/api'
import {
  fetchAdminStoreSettings,
  updateAdminStoreSettings,
} from '@/features/storeSettings/api'
import AdminSettings from './AdminSettings'

const feedback = vi.hoisted(() => ({
  showFeedback: vi.fn(),
  confirmFeedback: vi.fn(),
}))

const storeContext = vi.hoisted(() => ({
  applySettings: vi.fn(),
}))

vi.mock('@/context/feedbackContext', () => ({
  useFeedback: () => feedback,
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'admin-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@lomor.test',
      phone: null,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerifiedAt: '2026-01-01T00:00:00.000Z',
      lastLoginAt: '2026-01-02T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    isInitializing: false,
    isAuthenticated: true,
    refreshUser: vi.fn(),
    clearSession: vi.fn(),
  }),
}))

vi.mock('@/features/storeSettings/useStoreSettings', async () => {
  const { DEFAULT_PUBLIC_STORE_SETTINGS } = await import('@/features/storeSettings/defaults')
  return {
    useStoreSettings: () => ({
      settings: DEFAULT_PUBLIC_STORE_SETTINGS,
      isLoading: false,
      isFallback: false,
      error: null,
      refresh: vi.fn(),
      applySettings: storeContext.applySettings,
    }),
  }
})

vi.mock('@/features/storeSettings/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/storeSettings/api')>()
  return {
    ...actual,
    fetchAdminStoreSettings: vi.fn(),
    updateAdminStoreSettings: vi.fn(),
  }
})

const fetchMock = vi.mocked(fetchAdminStoreSettings)
const updateMock = vi.mocked(updateAdminStoreSettings)

const makeSettings = (overrides: Partial<AdminStoreSettings> = {}): AdminStoreSettings => ({
  id: 'default',
  storeName: 'LOMOR',
  storeLogoUrl: '/logo.png',
  description: 'Independent garments crafted in small runs.',
  contactEmail: 'hello@lomor.studio',
  phoneNumber: '+855 12 345 678',
  address: {
    line1: '12 Street 240',
    line2: 'Floor 2',
    city: 'Phnom Penh',
    stateProvince: 'Phnom Penh',
    postalCode: '120207',
    countryCode: 'KH',
  },
  currency: 'USD',
  usdToKhrRate: '4100.00',
  socialLinks: {
    website: 'https://lomor.studio',
    facebook: 'https://facebook.com/lomor',
    instagram: 'https://instagram.com/lomor',
    tiktok: null,
    x: null,
    youtube: null,
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const renderSettings = () =>
  render(
    <MemoryRouter>
      <AdminSettings />
    </MemoryRouter>,
  )

const openStoreSection = () => {
  const storeButtons = screen.getAllByRole('button', { name: /Store Settings/i })
  fireEvent.click(storeButtons[0]!)
}

const storePanel = () => within(document.getElementById('settings-section-store')!)

const inputValue = (label: RegExp): string =>
  (storePanel().getByLabelText(label) as HTMLInputElement | HTMLTextAreaElement).value

describe('AdminSettings — Store Settings', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    updateMock.mockReset()
    feedback.showFeedback.mockReset()
    storeContext.applySettings.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('loads existing store settings from GET /admin/store-settings and shows currency settings', async () => {
    fetchMock.mockResolvedValueOnce(makeSettings())

    renderSettings()
    openStoreSection()

    await waitFor(() => {
      expect(inputValue(/Store name/i)).toBe('LOMOR')
    })

    expect(inputValue(/Description/i)).toBe(
      'Independent garments crafted in small runs.',
    )
    expect(inputValue(/Contact email/i)).toBe('hello@lomor.studio')
    expect(inputValue(/Phone number/i)).toBe('+855 12 345 678')
    expect(inputValue(/Address line 1/i)).toBe('12 Street 240')
    expect(inputValue(/Country code/i)).toBe('KH')
    expect(inputValue(/Instagram/i)).toBe('https://instagram.com/lomor')

    const baseCurrency = storePanel().getByLabelText(/Base currency/i) as HTMLInputElement
    expect(baseCurrency.value).toBe('USD')
    expect(baseCurrency.readOnly).toBe(true)

    expect((storePanel().getByLabelText(/Store display currency/i) as HTMLSelectElement).value).toBe('USD')
    expect(inputValue(/Exchange rate/i)).toBe('4100.00')
    const rateHint = storePanel().getByText(/Manual rate used for display conversion only/i)
    expect(rateHint.textContent).toContain('1 USD = X KHR')
    expect(rateHint.textContent).toContain('1 USD = 4100.00 KHR')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('shows error state and retries when loading store settings fails', async () => {
    fetchMock.mockRejectedValueOnce(
      new ApiError('Unable to load store settings', { kind: 'server', status: 500 }),
    )
    fetchMock.mockResolvedValueOnce(makeSettings({ storeName: 'LOMOR Reloaded' }))

    renderSettings()
    openStoreSection()

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Something went wrong')
    })

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(inputValue(/Store name/i)).toBe('LOMOR Reloaded')
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('validates client-side fields before sending PATCH', async () => {
    fetchMock.mockResolvedValueOnce(makeSettings())

    renderSettings()
    openStoreSection()

    await waitFor(() => {
      expect(inputValue(/Store name/i)).toBe('LOMOR')
    })

    fireEvent.change(screen.getByLabelText(/Store name/i), { target: { value: '   ' } })
    fireEvent.change(screen.getByLabelText(/Contact email/i), { target: { value: 'bad-email' } })
    fireEvent.change(screen.getByLabelText(/Website/i), { target: { value: 'not-a-url' } })

    fireEvent.click(screen.getByRole('button', { name: /Save store settings/i }))

    expect(await screen.findByText('Store name is required.')).toBeTruthy()
    expect(screen.getByText('Enter a valid email address.')).toBeTruthy()
    expect(screen.getByText('Website URL must start with http:// or https://.')).toBeTruthy()
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('saves via PATCH, syncs storefront context, and prevents duplicate submissions while pending', async () => {
    fetchMock.mockResolvedValueOnce(makeSettings())

    let resolveSave!: (value: AdminStoreSettings) => void
    updateMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve
        }),
    )

    renderSettings()
    openStoreSection()

    await waitFor(() => {
      expect(inputValue(/Store name/i)).toBe('LOMOR')
    })

    fireEvent.change(storePanel().getByLabelText(/Store name/i), {
      target: { value: 'LOMOR Studio' },
    })
    fireEvent.change(storePanel().getByLabelText(/Phone number/i), {
      target: { value: '' },
    })
    fireEvent.change(storePanel().getByLabelText(/Store display currency/i), {
      target: { value: 'KHR' },
    })
    fireEvent.change(storePanel().getByLabelText(/Exchange rate/i), {
      target: { value: '4000' },
    })

    const saveButton = screen.getByRole('button', { name: /Save store settings/i })
    fireEvent.click(saveButton)
    fireEvent.click(saveButton)

    expect(updateMock).toHaveBeenCalledTimes(1)
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        storeName: 'LOMOR Studio',
        phoneNumber: null,
        currency: 'KHR',
        usdToKhrRate: 4000,
      }),
    )
    expect((screen.getByRole('button', { name: /Saving/i }) as HTMLButtonElement).disabled).toBe(true)

    const saved = makeSettings({ storeName: 'LOMOR Studio', phoneNumber: null, currency: 'KHR', usdToKhrRate: '4000.00' })
    resolveSave(saved)

    await waitFor(() => {
      expect(screen.getByText('Store settings saved successfully.')).toBeTruthy()
    })
    expect(storeContext.applySettings).toHaveBeenCalledTimes(1)
    expect(storeContext.applySettings).toHaveBeenCalledWith(saved)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(feedback.showFeedback).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'success', title: 'Store settings updated' }),
    )
  })

  it('validates exchange rate input before save', async () => {
    fetchMock.mockResolvedValueOnce(makeSettings())
    renderSettings()
    openStoreSection()
    await waitFor(() => expect(inputValue(/Store name/i)).toBe('LOMOR'))

    fireEvent.change(storePanel().getByLabelText(/Exchange rate/i), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: /Save store settings/i }))

    expect(await screen.findByText('Exchange rate must be greater than 0.')).toBeTruthy()
    expect(updateMock).not.toHaveBeenCalled()

    fireEvent.change(storePanel().getByLabelText(/Exchange rate/i), { target: { value: '4000.123' } })
    fireEvent.click(screen.getByRole('button', { name: /Save store settings/i }))

    expect(await screen.findByText('Exchange rate may have at most 2 decimal places.')).toBeTruthy()
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('preserves unsaved edits when switching Settings sections and handles save errors', async () => {
    fetchMock.mockResolvedValueOnce(makeSettings())
    updateMock.mockRejectedValueOnce(
      new ApiError('Phone number is invalid', { kind: 'validation', status: 400 }),
    )

    renderSettings()
    openStoreSection()

    await waitFor(() => {
      expect(inputValue(/Store name/i)).toBe('LOMOR')
    })

    fireEvent.change(screen.getByLabelText(/Store name/i), {
      target: { value: 'LOMOR Draft Edit' },
    })

    // Switch to Security and back to Store Settings
    fireEvent.click(screen.getAllByRole('button', { name: /Security/i })[0]!)
    openStoreSection()

    expect(inputValue(/Store name/i)).toBe('LOMOR Draft Edit')
    expect(screen.getByText('Unsaved changes')).toBeTruthy()

    // Failed PATCH preserves edited value and surfaces server error
    fireEvent.click(screen.getByRole('button', { name: /Save store settings/i }))
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Phone number is invalid')
    })
    expect(inputValue(/Store name/i)).toBe('LOMOR Draft Edit')
  })
})
