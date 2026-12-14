import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import POSPage, { VariantSelector } from './POSPage'
import type { PosProduct, PosSaleReceipt, PosVariantItem, PosVariantsResponse } from '@/types/api'

const { fetchPosVariantsMock, createPosSaleMock, showFeedbackMock } = vi.hoisted(() => ({
  fetchPosVariantsMock: vi.fn(),
  createPosSaleMock: vi.fn(),
  showFeedbackMock: vi.fn(),
}))

vi.mock('@/features/pos/api', () => ({
  fetchPosVariants: fetchPosVariantsMock,
  createPosSale: createPosSaleMock,
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: { firstName: 'Cash', lastName: 'ier', role: 'ADMIN' },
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

const productFrom = (variants: PosVariantItem[]): PosProduct => ({
  productId: variants[0]?.productId ?? 'empty',
  productName: variants[0]?.productName ?? 'Empty product',
  productSlug: 'product',
  productImage: null,
  productStatus: 'ACTIVE',
  productIsActive: true,
  variants,
  minPrice: '10.00',
  maxPrice: '10.00',
  variantCount: variants.length,
  totalAvailable: variants.reduce((total, variant) => total + variant.available, 0),
  optionNames: Array.from(new Set(variants.flatMap((variant) => variant.options.map((option) => option.optionName)))),
  optionValues: Object.fromEntries(
    Array.from(new Set(variants.flatMap((variant) => variant.options.map((option) => option.optionName))))
      .map((name) => [name, Array.from(new Set(variants.flatMap((variant) => variant.options
        .filter((option) => option.optionName === name)
        .map((option) => option.optionValue))))]),
  ),
})

beforeEach(() => {
  cleanup()
  fetchPosVariantsMock.mockReset()
  createPosSaleMock.mockReset()
  showFeedbackMock.mockReset()
  fetchPosVariantsMock.mockResolvedValue(response([]))
  createPosSaleMock.mockResolvedValue(receipt)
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
      }),
    ))
  })

  it('initializes a one-variant product to its only valid variant', async () => {
    const onlyVariant = makeVariant('jacket', 'jacket-black', 'JACKET-BLACK', [
      { optionName: 'Color', optionValue: 'Black' },
    ])
    fetchPosVariantsMock.mockResolvedValue(response([onlyVariant]))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /jacket/i }))
    const addButton = screen.getByRole('button', { name: /add to sale/i })
    expect((addButton as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(addButton)
    expect(await screen.findByRole('button', { name: /checkout/i })).toBeTruthy()
  })

  it('adds the only variant for a product with no options', async () => {
    const onlyVariant = makeVariant('jacket', 'jacket-default', 'JACKET-DEFAULT', [])
    fetchPosVariantsMock.mockResolvedValue(response([onlyVariant]))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /jacket/i }))
    expect(screen.getByText('No options to select.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /add to sale/i }))
    expect(await screen.findByRole('button', { name: /checkout/i })).toBeTruthy()
  })

  it('handles an empty variant list without allowing an add', () => {
    const emptyProduct: PosProduct = {
      productId: 'empty', productName: 'Empty product', productSlug: 'empty', productImage: null,
      productStatus: 'ACTIVE', productIsActive: true, variants: [], minPrice: '0.00', maxPrice: '0.00',
      variantCount: 0, totalAvailable: 0, optionNames: [], optionValues: {},
    }
    render(<VariantSelector isOpen onClose={vi.fn()} onSelect={vi.fn()} product={emptyProduct} />)

    expect(screen.getByText('No sellable variants are available for this product.')).toBeTruthy()
    expect((screen.getByRole('button', { name: /add to sale/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('does not carry a selection over when the selector switches products', () => {
    const shirt = productFrom([
      makeVariant('shirt', 'shirt-red', 'SHIRT-RED', [{ optionName: 'Color', optionValue: 'Red' }]),
      makeVariant('shirt', 'shirt-blue', 'SHIRT-BLUE', [{ optionName: 'Color', optionValue: 'Blue' }]),
    ])
    const jacket = productFrom([
      makeVariant('jacket', 'jacket-small', 'JACKET-S', [{ optionName: 'Size', optionValue: 'S' }]),
      makeVariant('jacket', 'jacket-large', 'JACKET-L', [{ optionName: 'Size', optionValue: 'L' }]),
    ])
    const { rerender } = render(<VariantSelector isOpen onClose={vi.fn()} onSelect={vi.fn()} product={shirt} />)

    fireEvent.click(screen.getByRole('button', { name: 'Red' }))
    rerender(<VariantSelector isOpen onClose={vi.fn()} onSelect={vi.fn()} product={jacket} />)

    expect(screen.getByRole('heading', { name: 'Select Jacket' })).toBeTruthy()
    expect((screen.getByRole('button', { name: /select all options to add/i }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Red' })).toBeNull()
  })
})

describe('POSPage payment workflows', () => {
  const addSingleShirtToCart = async () => {
    const shirt = makeVariant('shirt', 'shirt-black-m', 'SHIRT-BLK-M', [
      { optionName: 'Color', optionValue: 'Black' },
    ])
    fetchPosVariantsMock.mockResolvedValue(response([shirt]))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /shirt/i }))
    fireEvent.click(screen.getByRole('button', { name: /add to sale/i }))
    fireEvent.click(await screen.findByRole('button', { name: /checkout/i }))
  }

  it('displays all three payment methods and requires valid cash or card workflow', async () => {
    await addSingleShirtToCart()

    expect(screen.getByRole('button', { name: 'Cash' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Card' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'QR Code' })).toBeTruthy()

    const confirmButton = screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement
    expect(confirmButton.disabled).toBe(false)

    // Cash less than total cannot submit
    const cashInput = screen.getByPlaceholderText('10.00')
    fireEvent.change(cashInput, { target: { value: '5.00' } })
    expect(confirmButton.disabled).toBe(true)

    // Switching to Card shows external terminal guidance (no automatic verification claim)
    fireEvent.click(screen.getByRole('button', { name: 'Card' }))
    expect(screen.getByText(/No physical terminal is connected to LOMOR/i)).toBeTruthy()
    expect(confirmButton.disabled).toBe(false)
  })

  it('requires ABA provider selection and manual verification for QR Code, supports optional reference, and shows receipt details', async () => {
    createPosSaleMock.mockResolvedValue({
      ...receipt,
      paymentMethod: 'QR_CODE',
      payment: {
        ...receipt.payment,
        provider: 'ABA',
        method: 'QR_CODE',
        providerReference: 'ABA-TX-7788',
      },
    })

    await addSingleShirtToCart()
    fireEvent.click(screen.getByRole('button', { name: 'QR Code' }))

    // Exact amount and currency are clearly visible; manual verification warning is shown
    expect(screen.getAllByText(/\$10\.00/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/USD/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Verification is manual, not an ABA API check/i)).toBeTruthy()
    expect(screen.getByText(/LOMOR does not generate this QR/i)).toBeTruthy()

    const confirmButton = screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement
    // Cannot submit before manual verification confirmation
    expect(confirmButton.disabled).toBe(true)

    // Provider selector works: clearing provider prevents submission
    const providerSelect = screen.getByLabelText('QR Provider') as HTMLSelectElement
    expect(providerSelect.value).toBe('ABA')
    fireEvent.change(providerSelect, { target: { value: '' } })
    expect(screen.getByText(/Select a QR provider above/i)).toBeTruthy()
    expect(confirmButton.disabled).toBe(true)

    // Re-select ABA Merchant
    fireEvent.change(providerSelect, { target: { value: 'ABA' } })

    // Enter optional reference and confirm manual check
    fireEvent.change(screen.getByLabelText(/ABA transaction reference/i), {
      target: { value: '  ABA-TX-7788  ' },
    })
    fireEvent.click(screen.getByLabelText(/I checked the ABA Merchant transaction history/i))
    expect(confirmButton.disabled).toBe(false)

    fireEvent.click(confirmButton)

    await waitFor(() =>
      expect(createPosSaleMock).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentMethod: 'QR_CODE',
          paymentProvider: 'ABA',
          paymentConfirmed: true,
          paymentReference: 'ABA-TX-7788',
          confirmedAmount: '10.00',
          confirmedCurrency: 'USD',
          idempotencyKey: expect.any(String),
        }),
      ),
    )

    // Success dialog shows QR Code - ABA, provider ABA, PAID, and reference
    expect(await screen.findByRole('heading', { name: 'Sale Complete' })).toBeTruthy()
    expect(screen.getAllByText('QR Code - ABA').length).toBeGreaterThan(0)
    expect(screen.getAllByText('ABA').length).toBeGreaterThan(0)
    expect(screen.getAllByText('ABA-TX-7788').length).toBeGreaterThan(0)
    expect(screen.getAllByText('PAID').length).toBeGreaterThan(0)
  })

  it('omits paymentReference when left blank for QR Code checkout', async () => {
    createPosSaleMock.mockResolvedValue({
      ...receipt,
      paymentMethod: 'QR_CODE',
      payment: {
        ...receipt.payment,
        provider: 'ABA',
        method: 'QR_CODE',
        providerReference: null,
      },
    })

    await addSingleShirtToCart()
    fireEvent.click(screen.getByRole('button', { name: 'QR Code' }))
    fireEvent.click(screen.getByLabelText(/I checked the ABA Merchant transaction history/i))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => expect(createPosSaleMock).toHaveBeenCalledTimes(1))
    const payload = createPosSaleMock.mock.calls[0][0]
    expect(payload.paymentProvider).toBe('ABA')
    expect(payload.paymentConfirmed).toBe(true)
    expect('paymentReference' in payload).toBe(false)
  })

  it('reuses the same idempotencyKey on failed retry and rotates it after a completed sale', async () => {
    createPosSaleMock
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(receipt)
      .mockResolvedValueOnce(receipt)

    await addSingleShirtToCart()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => expect(createPosSaleMock).toHaveBeenCalledTimes(1))
    const firstKey = createPosSaleMock.mock.calls[0][0].idempotencyKey

    // Retry same sale after failure -> reuses exact same idempotencyKey
    fireEvent.click(screen.getByRole('button', { name: /checkout/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => expect(createPosSaleMock).toHaveBeenCalledTimes(2))
    const retryKey = createPosSaleMock.mock.calls[1][0].idempotencyKey
    expect(retryKey).toBe(firstKey)

    // Start a genuinely new sale -> gets a new idempotencyKey
    fireEvent.click(await screen.findByRole('button', { name: /New Sale/i }))
    fireEvent.click(await screen.findByRole('button', { name: /shirt/i }))
    fireEvent.click(screen.getByRole('button', { name: /add to sale/i }))
    fireEvent.click(await screen.findByRole('button', { name: /checkout/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => expect(createPosSaleMock).toHaveBeenCalledTimes(3))
    const nextSaleKey = createPosSaleMock.mock.calls[2][0].idempotencyKey
    expect(nextSaleKey).not.toBe(firstKey)
  })
})
