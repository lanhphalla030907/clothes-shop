import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import POSPage, { VariantSelector } from './POSPage'
import type { PosProduct, PosSaleReceipt, PosVariantItem, PosVariantsResponse } from '@/types/api'

const { fetchPosVariantsMock, createPosSaleMock, showFeedbackMock, fetchCategoriesMock } = vi.hoisted(() => ({
  fetchPosVariantsMock: vi.fn(),
  createPosSaleMock: vi.fn(),
  showFeedbackMock: vi.fn(),
  fetchCategoriesMock: vi.fn(),
}))

vi.mock('@/features/pos/api', () => ({
  fetchPosVariants: fetchPosVariantsMock,
  createPosSale: createPosSaleMock,
}))

vi.mock('@/features/catalogue/api', () => ({
  fetchCategories: fetchCategoriesMock,
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: { firstName: 'Cash', lastName: 'Ier', role: 'ADMIN', email: 'cashier@example.com' },
  }),
}))

vi.mock('@/features/storeSettings/useStoreCurrency', () => ({
  useStoreCurrencyConfig: () => ({ currency: 'USD', usdToKhrRate: 4100 }),
}))

vi.mock('@/features/storeSettings/useStoreSettings', () => ({
  useStoreSettings: () => ({
    settings: { storeName: 'LOMOR', storeLogoUrl: '/logo.png', currency: 'USD', usdToKhrRate: '4100' },
  }),
}))

vi.mock('@/context/feedbackContext', () => ({
  useFeedback: () => ({ showFeedback: showFeedbackMock }),
}))

const makeVariant = (
  productId: string,
  variantId: string,
  sku: string,
  options: PosVariantItem['options'],
): PosVariantItem => ({
  productId,
  productName: productId === 'shirt' ? 'Shirt' : 'Jacket',
  productSlug: productId,
  productImage: null,
  productStatus: 'ACTIVE',
  productIsActive: true,
  variantId,
  sku,
  options,
  optionLabels: options.map((option) => `${option.optionName}: ${option.optionValue}`),
  variantIsActive: true,
  price: '10.00',
  quantity: 5,
  reservedQuantity: 0,
  available: 5,
})

const response = (items: PosVariantItem[]): PosVariantsResponse => ({
  items,
  pagination: { page: 1, limit: 20, total: items.length, totalPages: 1 },
})

const receipt = {
  orderId: 'order-1',
  orderNumber: 'POS-001',
  status: 'COMPLETED',
  paymentMethod: 'CASH',
  paymentStatus: 'PAID',
  currency: 'USD',
  subtotal: '10.00',
  shippingFee: '0.00',
  discountAmount: '0.00',
  totalAmount: '10.00',
  itemCount: 1,
  lineCount: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  cashier: { id: 'cashier-1', name: 'Cash Ier', email: 'cashier@example.com' },
  items: [],
  payment: {
    id: 'payment-1',
    provider: 'POS',
    method: 'CASH',
    status: 'PAID',
    amount: '10.00',
    currency: 'USD',
    transactionId: 'txn-1',
    providerReference: null,
    paidAt: null,
  },
} satisfies PosSaleReceipt

const renderPage = () => render(<MemoryRouter><POSPage /></MemoryRouter>)



beforeEach(() => {
  cleanup()
  fetchPosVariantsMock.mockReset()
  createPosSaleMock.mockReset()
  showFeedbackMock.mockReset()
  fetchCategoriesMock.mockReset()
  fetchPosVariantsMock.mockResolvedValue(response([]))
  createPosSaleMock.mockResolvedValue(receipt)
  fetchCategoriesMock.mockResolvedValue([
    { id: 'cat-1', name: 'Tops', slug: 'tops', description: null, parentId: null, isActive: true, imageUrl: null, publicId: null, altText: null, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
    { id: 'cat-2', name: 'Pants', slug: 'pants', description: null, parentId: null, isActive: true, imageUrl: null, publicId: null, altText: null, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
  ])
})

describe('POSPage variant selection', () => {
  it('does not mount a selector before a product has been selected', async () => {
    renderPage()
    await waitFor(() => expect(fetchPosVariantsMock).toHaveBeenCalled())
    expect(screen.queryByRole('heading', { name: /select/i })).toBeNull()
  })

  it('opens a multiple-variant selector, adds the selected variant, and sends its ID at checkout', async () => {
    const redSmall = makeVariant('shirt', 'shirt-red-s', 'SHIRT-RED-S', [
      { optionName: 'Color', optionValue: 'Red' },
      { optionName: 'Size', optionValue: 'S' },
    ])
    const blueMedium = makeVariant('shirt', 'shirt-blue-m', 'SHIRT-BLUE-M', [
      { optionName: 'Color', optionValue: 'Blue' },
      { optionName: 'Size', optionValue: 'M' },
    ])
    fetchPosVariantsMock.mockResolvedValue(response([redSmall, blueMedium]))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /shirt/i }))
    expect(screen.getByRole('heading', { name: 'Select Shirt' })).toBeTruthy()
    expect((screen.getByRole('button', { name: /select all options to add/i }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Red' }))
    fireEvent.click(screen.getByRole('button', { name: 'S' }))
    fireEvent.click(screen.getByRole('button', { name: /add to sale/i }))

    expect(await screen.findByText('Color: Red · Size: S')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /checkout/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => expect(createPosSaleMock).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [{ variantId: 'shirt-red-s', quantity: 1 }],
        paymentMethod: 'CASH',
        currency: 'USD',
      }),
    ))
  })

  it('handles an empty variant list without allowing an add', () => {
    const emptyProduct: PosProduct = {
      productId: 'empty', productName: 'Empty product', productSlug: 'empty', productImage: null,
      productStatus: 'ACTIVE', productIsActive: true, variants: [], minPrice: '0.00', maxPrice: '0.00',
      variantCount: 0, totalAvailable: 0, optionNames: [], optionValues: {},
    }
    render(<VariantSelector isOpen onClose={vi.fn()} onSelect={vi.fn()} product={emptyProduct} formatMoney={(v) => `$${v}`} />)

    expect(screen.getByText('No sellable variants are available for this product.')).toBeTruthy()
    expect((screen.getByRole('button', { name: /add to sale/i }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('POSPage category and currency', () => {
  it('loads categories dynamically and filters by selected category, preserving search', async () => {
    const shirt = makeVariant('shirt', 'shirt-1', 'SHIRT-1', [{ optionName: 'Color', optionValue: 'Black' }])
    fetchPosVariantsMock.mockImplementation((query: any) => {
      if (query.categoryId === 'cat-1') return Promise.resolve(response([shirt]))
      return Promise.resolve(response([]))
    })

    renderPage()

    expect(await screen.findByRole('button', { name: 'All Products' })).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Tops' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pants' })).toBeTruthy()

    const search = screen.getByPlaceholderText('Search products...')
    fireEvent.change(search, { target: { value: 'shirt' } })

    // wait for debounced query to apply
    await waitFor(() => expect(fetchPosVariantsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ query: 'shirt' }),
      expect.anything(),
    ))

    fireEvent.click(screen.getByRole('button', { name: 'Tops' }))

    await waitFor(() => expect(fetchPosVariantsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ query: 'shirt', categoryId: 'cat-1' }),
      expect.anything(),
    ))
  })

  it('shows currency selector and switches displayed totals to KHR using store rate', async () => {
    const shirt = makeVariant('shirt', 'shirt-black-m', 'SHIRT-BLK-M', [{ optionName: 'Color', optionValue: 'Black' }])
    fetchPosVariantsMock.mockResolvedValue(response([shirt]))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /shirt/i }))
    fireEvent.click(screen.getByRole('button', { name: /add to sale/i }))

    // USD by default
    expect(await screen.findAllByText('$10.00')).toBeTruthy()

    // switch to KHR
    fireEvent.click(screen.getByRole('button', { name: 'KHR ៛' }))
    await waitFor(() => {
      expect(screen.getAllByText(/KHR\s*41,000/).length).toBeGreaterThan(0)
    })

    // checkout uses KHR currency
    fireEvent.click(screen.getByRole('button', { name: /checkout/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => expect(createPosSaleMock).toHaveBeenCalledWith(
      expect.objectContaining({ currency: 'KHR', paymentMethod: 'CASH' }),
    ))
  })

  it('renders POS navbar with back to dashboard and cashier identity', async () => {
    renderPage()
    expect(await screen.findByText('Point of Sale')).toBeTruthy()
    expect(screen.getByRole('link', { name: /dashboard/i }).getAttribute('href')).toBe('/admin')
    expect(screen.getByText('Cash Ier')).toBeTruthy()
    expect(screen.getByText('Admin')).toBeTruthy()
  })

  it('requests 15 products per page with groupBy=product and navigates pagination', async () => {
    const shirt = makeVariant('shirt', 'shirt-1', 'SHIRT-1', [{ optionName: 'Color', optionValue: 'Black' }])
    fetchPosVariantsMock.mockResolvedValue({
      items: [shirt],
      pagination: { page: 1, limit: 15, total: 18, totalPages: 2 },
    })

    renderPage()

    await waitFor(() =>
      expect(fetchPosVariantsMock).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, limit: 15, groupBy: 'product' }),
        expect.anything(),
      ),
    )

    expect(await screen.findByText('Page 1 of 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))

    await waitFor(() =>
      expect(fetchPosVariantsMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, limit: 15, groupBy: 'product' }),
        expect.anything(),
      ),
    )
  })
})

describe('POSPage mobile responsive cart', () => {
  it('shows persistent bottom checkout bar and opens cart drawer on mobile screens', async () => {
    const originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    try {
      const shirt = makeVariant('shirt', 'shirt-black-m', 'SHIRT-BLK-M', [{ optionName: 'Color', optionValue: 'Black' }])
      fetchPosVariantsMock.mockResolvedValue(response([shirt]))
      renderPage()

      // Checkout button is visible (disabled when cart is empty)
      const checkoutBefore = await screen.findByRole('button', { name: /checkout/i })
      expect((checkoutBefore as HTMLButtonElement).disabled).toBe(true)

      // Add a product
      fireEvent.click(await screen.findByRole('button', { name: /shirt/i }))
      fireEvent.click(screen.getByRole('button', { name: /add to sale/i }))

      // Bottom bar shows item count & enabled Checkout button
      const viewCartBtn = await screen.findByRole('button', { name: /view cart \(1 item\)/i })
      expect(viewCartBtn).toBeTruthy()
      const checkoutAfter = screen.getByRole('button', { name: /checkout/i })
      expect((checkoutAfter as HTMLButtonElement).disabled).toBe(false)

      // Open drawer to inspect items and clear button
      fireEvent.click(viewCartBtn)
      expect(screen.getByRole('dialog', { name: 'Current Sale' })).toBeTruthy()
      expect(screen.getByText('Color: Black')).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy()

      // Checkout directly from inside the drawer
      fireEvent.click(screen.getByRole('button', { name: /checkout/i }))
      fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

      await waitFor(() => expect(createPosSaleMock).toHaveBeenCalledWith(
        expect.objectContaining({
          items: [{ variantId: 'shirt-black-m', quantity: 1 }],
          paymentMethod: 'CASH',
          currency: 'USD',
        }),
      ))
    } finally {
      window.matchMedia = originalMatchMedia
    }
  })
})
