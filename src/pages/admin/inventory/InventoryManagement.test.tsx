import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import InventoryManagement from './InventoryManagement'
import type {
  Inventory,
  InventoryMovement,
  InventoryMovementListResponse,
  ProductOptionsConfiguration,
  StockAlertsResponse,
} from '@/types/api'

const {
  fetchStockAlertsMock,
  fetchOptionsMock,
  fetchInventoryMock,
  fetchMovementsMock,
  createMovementMock,
  showFeedbackMock,
  confirmFeedbackMock,
} = vi.hoisted(() => ({
  fetchStockAlertsMock: vi.fn(),
  fetchOptionsMock: vi.fn(),
  fetchInventoryMock: vi.fn(),
  fetchMovementsMock: vi.fn(),
  createMovementMock: vi.fn(),
  showFeedbackMock: vi.fn(),
  confirmFeedbackMock: vi.fn(),
}))

vi.mock('@/features/adminDashboard/api', () => ({
  fetchStockAlerts: fetchStockAlertsMock,
}))

vi.mock('@/features/adminProducts/subresourcesApi', () => ({
  fetchAdminProductOptions: fetchOptionsMock,
  fetchAdminInventory: fetchInventoryMock,
  fetchAdminInventoryMovements: fetchMovementsMock,
  createAdminInventoryMovement: createMovementMock,
}))

vi.mock('@/features/adminProducts/components/ProductSelector', () => ({
  ProductSelector: ({
    onSelect,
  }: {
    onSelect: (product: { id: string; name: string }) => void
  }) => (
    <button
      type="button"
      onClick={() => onSelect({ id: 'prod-1', name: 'Alpha Product' })}
    >
      Select Alpha Product
    </button>
  ),
}))

vi.mock('@/context/feedbackContext', () => ({
  useFeedback: () => ({
    showFeedback: showFeedbackMock,
    confirmFeedback: confirmFeedbackMock,
  }),
}))

const summaryResponse: StockAlertsResponse = {
  summary: { inStock: 5, lowStock: 2, outOfStock: 1, total: 8 },
  items: [],
  pagination: { page: 1, limit: 10, total: 8, totalPages: 1 },
}

const optionsConfig: ProductOptionsConfiguration = {
  productId: 'prod-1',
  revision: 1,
  options: [],
  variants: [
    {
      id: 'var-1',
      sku: 'SKU-RED',
      price: '10.00',
      isActive: true,
      optionValueIds: [],
      options: [{ optionName: 'Color', optionValue: 'Red' }],
      inventory: { quantity: 5, reservedQuantity: 1, available: 4 },
    },
    {
      id: 'var-2',
      sku: 'SKU-BLUE',
      price: '12.00',
      isActive: true,
      optionValueIds: [],
      options: [{ optionName: 'Color', optionValue: 'Blue' }],
      inventory: { quantity: 20, reservedQuantity: 0, available: 20 },
    },
  ],
}

const inventory: Inventory = {
  id: 'inv-1',
  variantId: 'var-1',
  quantity: 5,
  reservedQuantity: 1,
  available: 4,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const movement: InventoryMovement = {
  id: 'mov-1',
  inventoryId: 'inv-1',
  variantId: 'var-1',
  productId: 'prod-1',
  movementType: 'IN',
  quantity: 5,
  previousPhysicalQuantity: 5,
  newPhysicalQuantity: 10,
  previousReservedQuantity: 1,
  reason: 'RESTOCK',
  note: 'delivery arrived',
  createdByAdmin: {
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@example.com',
  },
  createdAt: '2026-01-02T10:00:00.000Z',
}

const emptyHistory: InventoryMovementListResponse = {
  items: [],
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
}

const historyWithMovement: InventoryMovementListResponse = {
  items: [movement],
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <InventoryManagement />
    </MemoryRouter>,
  )

beforeEach(() => {
  cleanup()
  fetchStockAlertsMock.mockReset()
  fetchOptionsMock.mockReset()
  fetchInventoryMock.mockReset()
  fetchMovementsMock.mockReset()
  createMovementMock.mockReset()
  showFeedbackMock.mockReset()
  confirmFeedbackMock.mockReset()

  fetchStockAlertsMock.mockResolvedValue(summaryResponse)
  fetchOptionsMock.mockResolvedValue(optionsConfig)
  fetchInventoryMock.mockResolvedValue(inventory)
  fetchMovementsMock.mockResolvedValue(emptyHistory)
  confirmFeedbackMock.mockResolvedValue(true)
})

describe('InventoryManagement', () => {
  it('renders the page header, overview cards and pre-selection empty state', async () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'Inventory Management' }),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'Manage product variant stock, stock movements, and inventory history.',
      ),
    ).toBeTruthy()

    const totalGroup = await screen.findByRole('group', {
      name: 'Total variants',
    })
    await waitFor(() => expect(within(totalGroup).getByText('8')).toBeTruthy())
    expect(
      within(
        screen.getByRole('group', { name: 'In stock variants' }),
      ).getByText('5'),
    ).toBeTruthy()
    expect(
      within(
        screen.getByRole('group', { name: 'Low stock variants' }),
      ).getByText('2'),
    ).toBeTruthy()
    expect(
      within(
        screen.getByRole('group', { name: 'Out of stock variants' }),
      ).getByText('1'),
    ).toBeTruthy()

    expect(
      screen.getByRole('heading', { name: 'Choose a product to get started' }),
    ).toBeTruthy()
  })

  it('loads variants for the selected product and filters them by SKU and stock status', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Select Alpha Product' }))

    expect(await screen.findByText('SKU-RED')).toBeTruthy()
    expect(screen.getByText('SKU-BLUE')).toBeTruthy()
    expect(fetchOptionsMock).toHaveBeenCalledWith(
      'prod-1',
      expect.any(AbortSignal),
    )
    expect(
      screen.getByRole('heading', { name: 'Select a variant' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Stock status'), {
      target: { value: 'low' },
    })

    expect(screen.getByText('SKU-RED')).toBeTruthy()
    expect(screen.queryByText('SKU-BLUE')).toBeNull()
    expect(screen.getByText('1 variant shown')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Variant / SKU search'), {
      target: { value: 'blue' },
    })

    expect(screen.getByText('No variants match these filters')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getByText('SKU-BLUE')).toBeTruthy()
  })

  it('loads inventory and movement history for the selected variant', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Select Alpha Product' }))
    fireEvent.click(await screen.findByRole('button', { name: /SKU-RED/ }))

    expect(fetchInventoryMock).toHaveBeenCalledWith(
      'prod-1',
      'var-1',
      expect.any(AbortSignal),
    )
    expect(
      await screen.findByText('Physical stock'),
    ).toBeTruthy()
    expect(screen.getByText('Reserved stock')).toBeTruthy()
    expect(screen.getByText('Available stock')).toBeTruthy()
    await waitFor(() =>
      expect(fetchMovementsMock).toHaveBeenCalledWith(
        'prod-1',
        'var-1',
        { page: 1, limit: 10 },
        expect.any(AbortSignal),
      ),
    )
    expect(await screen.findByText('No stock movements yet')).toBeTruthy()
  })

  it('records a stock in movement and refreshes inventory and variant data', async () => {
    createMovementMock.mockResolvedValue({
      movement,
      inventory: { ...inventory, quantity: 10, available: 9 },
    })

    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Select Alpha Product' }))
    fireEvent.click(await screen.findByRole('button', { name: /SKU-RED/ }))

    await screen.findByText('Physical stock')
    await screen.findByText('No stock movements yet')
    fetchMovementsMock.mockResolvedValue(historyWithMovement)
    fireEvent.click(screen.getByRole('button', { name: /Stock in/ }))

    const form = screen.getByRole('form', { name: 'Stock in form' })
    fireEvent.change(within(form).getByLabelText(/Quantity/), {
      target: { value: '5' },
    })
    fireEvent.submit(form)

    await waitFor(() => expect(confirmFeedbackMock).toHaveBeenCalled())
    await waitFor(() =>
      expect(createMovementMock).toHaveBeenCalledWith('prod-1', 'var-1', {
        movementType: 'IN',
        quantity: 5,
        reason: 'RESTOCK',
      }),
    )

    await waitFor(() =>
      expect(showFeedbackMock).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'success' }),
      ),
    )
    await waitFor(() =>
      expect(fetchInventoryMock.mock.calls.length).toBeGreaterThanOrEqual(2),
    )
    await waitFor(() =>
      expect(fetchOptionsMock.mock.calls.length).toBeGreaterThanOrEqual(2),
    )
    expect(await screen.findByText('delivery arrived')).toBeTruthy()
    await waitFor(() =>
      expect(screen.queryByRole('form', { name: 'Stock in form' })).toBeNull(),
    )
  })
})
