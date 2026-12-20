import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import type { CartLine, CartLineProduct } from '@/types/api'
import Bag from './Bag'

const state = vi.hoisted(() => ({ lines: [] as unknown[] }))

vi.mock('@/features/cart/useCartActions', () => ({
  useCartActions: () => ({
    isLoading: false,
    error: undefined,
    lines: state.lines,
    itemCount: state.lines.length,
    cart: { subtotal: '39.98' },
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

vi.mock('@/features/storeSettings/useStoreCurrency', () => ({
  useStoreCurrencyConfig: () => ({ currency: 'USD', usdToKhrRate: 4100 }),
}))

const product = (overrides: Partial<CartLineProduct> = {}): CartLineProduct => ({
  id: 'p1',
  name: 'Cotton Tee',
  slug: 'cotton-tee',
  basePrice: '19.99',
  status: 'ACTIVE',
  isActive: true,
  image: {
    imageUrl: 'https://cdn.example.com/tee-front.jpg',
    altText: 'Tee front',
  },
  ...overrides,
})

const line = (
  overrides: Partial<CartLine> = {},
  productOverrides: Partial<CartLineProduct> = {},
): CartLine => ({
  id: 'l1',
  cartId: 'c1',
  variantId: 'v1',
  quantity: 2,
  available: 5,
  exceedsAvailable: false,
  unitPrice: '19.99',
  lineTotal: '39.98',
  product: product(productOverrides),
  variant: {
    id: 'v1',
    sku: 'TEE-M',
    price: '19.99',
    isActive: true,
    options: [{ optionName: 'Size', optionValue: 'M' }],
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const renderBag = () =>
  render(
    <MemoryRouter>
      <Bag />
    </MemoryRouter>,
  )

describe('Bag product thumbnails', () => {
  beforeEach(() => {
    state.lines = []
  })

  afterEach(() => cleanup())

  it('shows the image beside the product name with square, rounded, cover styling', () => {
    state.lines = [line()]
    renderBag()

    const img = screen.getByRole('img', { name: 'Tee front' })
    expect(img.getAttribute('src')).toBe('https://cdn.example.com/tee-front.jpg')
    expect(img.className).toContain('object-cover')

    const thumbnail = img.closest('div')
    expect(thumbnail?.className).toContain('size-20')
    expect(thumbnail?.className).toContain('sm:size-24')
    expect(thumbnail?.className).toContain('rounded-md')

    expect(screen.getByRole('link', { name: 'Cotton Tee' })).toBeTruthy()
  })

  it('falls back to a quiet name plate when the product has no image', () => {
    state.lines = [line({}, { image: null })]
    renderBag()

    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByLabelText('Cotton Tee')).toBeTruthy()
  })

  it('falls back when the image fails to load', () => {
    state.lines = [line()]
    renderBag()

    fireEvent.error(screen.getByRole('img', { name: 'Tee front' }))

    expect(screen.queryByRole('img', { name: 'Tee front' })).toBeNull()
    expect(screen.getByText('Tee front')).toBeTruthy()
  })

  it('uses the product image for every variant of the same product', () => {
    state.lines = [
      line({ id: 'l1', variantId: 'v1' }),
      line({
        id: 'l2',
        variantId: 'v2',
        variant: {
          id: 'v2',
          sku: 'TEE-L',
          price: '19.99',
          isActive: true,
          options: [{ optionName: 'Size', optionValue: 'L' }],
        },
      }),
    ]
    renderBag()

    const images = screen.getAllByRole('img', { name: 'Tee front' })
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      'https://cdn.example.com/tee-front.jpg',
      'https://cdn.example.com/tee-front.jpg',
    ])
    expect(screen.getByText('Size: M')).toBeTruthy()
    expect(screen.getByText('Size: L')).toBeTruthy()
  })

  it('keeps stock, quantity and remove controls while showing the thumbnail', () => {
    state.lines = [line()]
    renderBag()

    expect(
      screen.getByRole('button', {
        name: 'Remove Cotton Tee, TEE-M from your bag',
      }),
    ).toBeTruthy()
    expect(screen.getByText('5 in stock')).toBeTruthy()
    expect(screen.getByText('Line total')).toBeTruthy()
    expect(screen.getAllByText('$19.99').length).toBeGreaterThan(0)
  })
})
