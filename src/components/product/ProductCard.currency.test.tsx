import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  // @ts-expect-error test shim
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})
import { MemoryRouter } from 'react-router-dom'
import type { PublicStoreSettings } from '@/types/api'
import { StoreSettingsProvider } from '@/features/storeSettings/StoreSettingsProvider'
import { fetchPublicStoreSettings } from '@/features/storeSettings/api'
import { useStoreSettings } from '@/features/storeSettings/useStoreSettings'
import { ProductCard } from './ProductCard'
import type { CataloguePiece } from '@/types'

vi.mock('@/features/storeSettings/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/storeSettings/api')>()
  return { ...actual, fetchPublicStoreSettings: vi.fn() }
})

vi.mock('./SaveToWishlist', () => ({
  SaveToWishlist: () => null,
}))

vi.mock('@/features/cart/useCartActions', () => ({
  useCartActions: () => ({
    add: vi.fn(),
    isPendingVariant: () => false,
    actionError: undefined,
  }),
}))

const mockedFetch = vi.mocked(fetchPublicStoreSettings)

const piece: CataloguePiece = {
  id: 'p1',
  slug: 'studio-shirt',
  name: 'Studio Shirt',
  category: 'Tops',
  categoryId: 'c1',
  categorySlug: 'tops',
  price: '1290.00',
  images: ['/shirt.jpg'],
  isAvailable: true,
}

const baseSettings = (currency: string, usdToKhrRate = '4100.00'): PublicStoreSettings => ({
  storeName: 'LOMOR',
  storeLogoUrl: '/logo.png',
  description: null,
  contactEmail: null,
  phoneNumber: null,
  address: null,
  currency,
  usdToKhrRate,
  socialLinks: null,
})

function CurrencySwitcher() {
  const { applySettings } = useStoreSettings()
  return (
    <div>
      <button onClick={() => applySettings(baseSettings('KHR', '4100'))}>switch-khr</button>
      <button onClick={() => applySettings(baseSettings('KHR', '4000'))}>rate-4000</button>
      <button onClick={() => applySettings(baseSettings('USD', '4000'))}>switch-usd</button>
    </div>
  )
}

describe('ProductCard live store currency', () => {
  beforeEach(() => mockedFetch.mockReset())
  afterEach(() => cleanup())

  it('renders live price using USD store currency', async () => {
    mockedFetch.mockResolvedValueOnce(baseSettings('USD'))
    render(
      <MemoryRouter>
        <StoreSettingsProvider>
          <ProductCard piece={piece} />
        </StoreSettingsProvider>
      </MemoryRouter>,
    )
    await waitFor(() => expect(screen.getByText('$1,290.00')).toBeTruthy())
  })

  it('renders live price using KHR store currency and updates when currency/rate change', async () => {
    mockedFetch.mockResolvedValueOnce(baseSettings('USD', '4100'))
    render(
      <MemoryRouter>
        <StoreSettingsProvider>
          <ProductCard piece={piece} />
          <CurrencySwitcher />
        </StoreSettingsProvider>
      </MemoryRouter>,
    )
    await waitFor(() => expect(screen.getByText('$1,290.00')).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: 'switch-khr' }))
    await waitFor(() => expect(screen.getByText('KHR 5,289,000')).toBeTruthy()) // 1290 * 4100

    fireEvent.click(screen.getByRole('button', { name: 'rate-4000' }))
    await waitFor(() => expect(screen.getByText('KHR 5,160,000')).toBeTruthy()) // 1290 * 4000
    expect(screen.queryByText('KHR 5,289,000')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'switch-usd' }))
    await waitFor(() => expect(screen.getByText('$1,290.00')).toBeTruthy())
  })

  it('falls back to USD when store settings are unavailable', async () => {
    mockedFetch.mockRejectedValueOnce(new Error('network'))
    render(
      <MemoryRouter>
        <StoreSettingsProvider>
          <ProductCard piece={piece} />
        </StoreSettingsProvider>
      </MemoryRouter>,
    )
    await waitFor(() => expect(screen.getByText('$1,290.00')).toBeTruthy())
  })
})
