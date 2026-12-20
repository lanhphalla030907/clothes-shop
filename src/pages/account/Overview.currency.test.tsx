import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import type { PublicStoreSettings } from '@/types/api'
import { StoreSettingsProvider } from '@/features/storeSettings/StoreSettingsProvider'
import { fetchPublicStoreSettings } from '@/features/storeSettings/api'
import Overview from './Overview'

vi.mock('@/features/storeSettings/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/storeSettings/api')>()
  return { ...actual, fetchPublicStoreSettings: vi.fn() }
})

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ user: { firstName: 'Jane', email: 'jane@example.com' } }),
}))
vi.mock('@/features/orders/useOrders', () => ({
  useOrders: () => ({
    isLoading: false,
    error: undefined,
    data: [
      {
        id: 'o1',
        orderNumber: 'ORD-1',
        createdAt: '2026-01-01T00:00:00Z',
        itemCount: 1,
        status: 'PENDING',
        totalAmount: '99.00',
        currency: 'USD', // historical record currency must remain USD
      },
    ],
    refetch: vi.fn(),
  }),
}))
vi.mock('@/features/cart/useCartActions', () => ({
  useCartActions: () => ({
    isLoading: false,
    error: undefined,
    itemCount: 1,
    cart: { subtotal: '20.00' },
    lines: [{ id: 'l1', quantity: 1 }],
  }),
}))
vi.mock('@/features/wishlist/useWishlistActions', () => ({
  useWishlistActions: () => ({ isLoading: false, error: undefined, items: [], itemCount: 0 }),
}))
vi.mock('@/features/addresses/useAddressActions', () => ({
  useAddressActions: () => ({ isLoading: false, error: undefined, defaultAddress: null, addresses: [] }),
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

describe('Overview currency separation', () => {
  beforeEach(() => mockedFetch.mockReset())
  afterEach(() => cleanup())

  it('uses store currency for live bag subtotal but keeps historical order currency', async () => {
    mockedFetch.mockResolvedValueOnce(settings('KHR'))
    render(
      <MemoryRouter>
        <StoreSettingsProvider>
          <Overview />
        </StoreSettingsProvider>
      </MemoryRouter>,
    )
    await waitFor(() => expect(screen.getByText('KHR 82,000')).toBeTruthy()) // bag subtotal (live USD-base 20.00 * 4100)
    expect(screen.getByText('$99.00')).toBeTruthy() // historical order record currency unchanged
    expect(screen.queryByText('KHR 99')).toBeNull()
  })
})
