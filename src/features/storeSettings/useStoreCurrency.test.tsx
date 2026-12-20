import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PublicStoreSettings } from '@/types/api'
import { fetchPublicStoreSettings } from './api'
import { StoreSettingsProvider } from './StoreSettingsProvider'
import { useStoreCurrency } from './useStoreCurrency'

vi.mock('./api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api')>()
  return { ...actual, fetchPublicStoreSettings: vi.fn() }
})

const mockedFetch = vi.mocked(fetchPublicStoreSettings)

function Probe() {
  const currency = useStoreCurrency()
  return <div data-testid="currency">{currency}</div>
}

describe('useStoreCurrency', () => {
  beforeEach(() => {
    mockedFetch.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('reads currency from StoreSettingsProvider (no extra source)', async () => {
    const settings: PublicStoreSettings = {
      storeName: 'LOMOR',
      storeLogoUrl: '/logo.png',
      description: null,
      contactEmail: null,
      phoneNumber: null,
      address: null,
      currency: 'KHR',
      usdToKhrRate: '4100.00',
      socialLinks: null,
    }
    mockedFetch.mockResolvedValueOnce(settings)

    render(
      <StoreSettingsProvider>
        <Probe />
      </StoreSettingsProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('currency').textContent).toBe('KHR')
    })
    expect(mockedFetch).toHaveBeenCalledTimes(1)
  })

  it('falls back to USD when provider has no currency value', async () => {
    mockedFetch.mockResolvedValueOnce({
      storeName: 'LOMOR',
      storeLogoUrl: '/logo.png',
      description: null,
      contactEmail: null,
      phoneNumber: null,
      address: null,
      currency: '',
      usdToKhrRate: '4100.00',
      socialLinks: null,
    } as unknown as PublicStoreSettings)

    render(
      <StoreSettingsProvider>
        <Probe />
      </StoreSettingsProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('currency').textContent).toBe('USD')
    })
  })
})
