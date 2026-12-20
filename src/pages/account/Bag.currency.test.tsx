import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import type { PublicStoreSettings } from '@/types/api'
import { StoreSettingsProvider } from '@/features/storeSettings/StoreSettingsProvider'
import { fetchPublicStoreSettings } from '@/features/storeSettings/api'
import Bag from './Bag'

vi.mock('@/features/storeSettings/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/storeSettings/api')>()
  return { ...actual, fetchPublicStoreSettings: vi.fn() }
})

vi.mock('@/features/cart/useCartActions', () => ({
  useCartActions: () => ({
    isLoading: false,
    error: undefined,
    lines: [
      {
        id: 'l1',
        quantity: 2,
        unitPrice: '10.00',
        lineTotal: '20.00',
        available: 5,
        exceedsAvailable: false,
        product: { id: 'p1', name: 'Shirt', slug: 'shirt', basePrice: '10.00', status: 'ACTIVE', isActive: true, image: null },
        variant: { id: 'v1', sku: 'SKU1', price: '10.00', isActive: true, options: [] },
      },
    ],
    itemCount: 2,
    cart: { subtotal: '20.00' },
    isRefreshing: false,
    isClearing: false,
    isPendingLine: () => false,
    actionError: undefined,
    dismissActionError: vi.fn(),
    refetch: vi.fn(),
    clear: vi.fn(),
    setQuantity: vi.fn(),
    removeLine: vi.fn(),
  }),
}))

const mockedFetch = vi.mocked(fetchPublicStoreSettings)

const settings = (currency: string): PublicStoreSettings => ({
  storeName: 'LOMOR',
  storeLogoUrl: '/logo.png',
  description: null,
  contactEmail: null,
  phoneNumber: null,
  address: null,
  currency,
  usdToKhrRate: '4100.00',
  socialLinks: null,
})

describe('Bag live store currency', () => {
  beforeEach(() => mockedFetch.mockReset())
  afterEach(() => cleanup())

  it('uses store currency for live cart amounts (USD base converted to KHR)', async () => {
    mockedFetch.mockResolvedValueOnce(settings('KHR'))
    render(
      <MemoryRouter>
        <StoreSettingsProvider>
          <Bag />
        </StoreSettingsProvider>
      </MemoryRouter>,
    )
    // 20.00 USD * 4100 = 82,000 KHR (live USD-base cart amounts converted for display)
    await waitFor(() => expect(screen.getAllByText('KHR 82,000').length).toBeGreaterThan(0))
    expect(screen.queryByText('$20.00')).toBeNull()
  })
})
