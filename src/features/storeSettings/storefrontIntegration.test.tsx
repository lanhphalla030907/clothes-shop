import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { ApiError } from '@/lib/api/errors'
import type { PublicStoreSettings } from '@/types/api'
import { fetchPublicStoreSettings } from '@/features/storeSettings/api'
import { StoreSettingsProvider } from '@/features/storeSettings/StoreSettingsProvider'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { Hero } from '@/components/home/Hero'
import About from '@/pages/public/About'

vi.mock('@/features/storeSettings/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/storeSettings/api')>()
  return {
    ...actual,
    fetchPublicStoreSettings: vi.fn(),
  }
})

vi.mock('@/features/auth/useAuth', () => ({
  displayName: () => '',
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    isInitializing: false,
    logout: vi.fn(),
  }),
}))

vi.mock('@/features/cart/useCartActions', () => ({
  useCartActions: () => ({ itemCount: 0 }),
}))

vi.mock('@/features/wishlist/useWishlistActions', () => ({
  useWishlistActions: () => ({ itemCount: 0 }),
}))

vi.mock('@/hooks/useUI', () => ({
  useUI: () => ({
    isMenuOpen: false,
    openMenu: vi.fn(),
    closeMenu: vi.fn(),
  }),
}))

vi.mock('@/features/notifications/NotificationCenter', () => ({
  NotificationCenter: () => null,
}))

const fetchPublicMock = vi.mocked(fetchPublicStoreSettings)

const renderStorefront = () =>
  render(
    <MemoryRouter>
      <StoreSettingsProvider>
        <Navbar />
        <Hero />
        <About />
        <Footer />
      </StoreSettingsProvider>
    </MemoryRouter>,
  )

describe('Public storefront store-settings integration', () => {
  beforeEach(() => {
    fetchPublicMock.mockReset()
    class IntersectionObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
    vi.stubGlobal('IntersectionObserver', IntersectionObserverMock)
  })

  afterEach(() => {
    cleanup()
  })

  it('fetches GET /store-settings/public once and integrates Navbar, Footer, Hero, and About', async () => {
    const publicSettings: PublicStoreSettings = {
      storeName: 'LOMOR Atelier',
      storeLogoUrl: 'https://res.cloudinary.com/lomor/image/upload/logo.png',
      description: 'Architectural everyday silhouettes.',
      contactEmail: 'care@lomor.studio',
      phoneNumber: '+855 12 888 999',
      address: {
        line1: '18 Street 240',
        line2: null,
        city: 'Phnom Penh',
        stateProvince: null,
        postalCode: '120207',
        countryCode: 'KH',
      },
      currency: 'USD',
      usdToKhrRate: '4100.00',
      socialLinks: {
        website: 'https://lomor.studio',
        instagram: 'https://instagram.com/lomor',
        facebook: null,
        tiktok: null,
        x: 'javascript:alert(1)',
        youtube: null,
      },
    }
    fetchPublicMock.mockResolvedValueOnce(publicSettings)

    renderStorefront()

    await waitFor(() => {
      expect(screen.getByText('Welcome to LOMOR Atelier')).toBeTruthy()
    })

    // Single shared request across Navbar, Hero, About, and Footer
    expect(fetchPublicMock).toHaveBeenCalledTimes(1)

    // Navbar logo + alt + home link
    const navLogo = screen.getAllByAltText('LOMOR Atelier Logo')[0]!
    expect(navLogo.getAttribute('src')).toBe(
      'https://res.cloudinary.com/lomor/image/upload/logo.png',
    )

    // Broken image falls back to /logo.png
    fireEvent.error(navLogo)
    expect(navLogo.getAttribute('src')).toBe('/logo.png')

    // Footer renders description, contact info, and valid social links (rejects unsafe javascript: URL)
    expect(screen.getAllByText('Architectural everyday silhouettes.').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('link', { name: 'care@lomor.studio' }).getAttribute('href')).toBe(
      'mailto:care@lomor.studio',
    )
    expect(screen.getByRole('link', { name: '+855 12 888 999' }).getAttribute('href')).toBe(
      'tel:+85512888999',
    )
    expect(screen.getByText('18 Street 240, Phnom Penh, 120207, KH')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Instagram' }).getAttribute('href')).toBe(
      'https://instagram.com/lomor',
    )
    expect(screen.queryByRole('link', { name: 'X' })).toBeNull()

    // Hero and About display updated store name without hardcoded CTRL branding
    expect(screen.getByRole('link', { name: 'LOMOR Atelier home' }).textContent).toContain(
      'LOMOR Atelier',
    )
    expect(screen.queryByText(/\bCTRL\b/)).toBeNull()
  })

  it('uses LOMOR and /logo.png fallback when public API fails without breaking rendering', async () => {
    fetchPublicMock.mockRejectedValueOnce(
      new ApiError('Network down', { kind: 'network' }),
    )

    renderStorefront()

    await waitFor(() => {
      expect(fetchPublicMock).toHaveBeenCalledTimes(1)
    })

    expect(screen.getByText('Welcome to LOMOR')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'LOMOR home' }).textContent).toContain('LOMOR')
    expect(screen.getAllByAltText('LOMOR Logo')[0]!.getAttribute('src')).toBe('/logo.png')
    expect(screen.queryByText(/\bCTRL\b/)).toBeNull()
  })
})
