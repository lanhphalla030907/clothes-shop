import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import InventoryManagement from './InventoryManagement'
import type {
  Inventory,
  InventoryAnalyticsResponse,
  InventoryMovement,
  InventoryMovementListResponse,
  StockAlertsResponse,
} from '@/types/api'

const {
  fetchStockAlertsMock,
  fetchAnalyticsMock,
  fetchInventoryMock,
  fetchMovementsMock,
  createMovementMock,
  showFeedbackMock,
  confirmFeedbackMock,
} = vi.hoisted(() => ({
  fetchStockAlertsMock: vi.fn(),
  fetchAnalyticsMock: vi.fn(),
  fetchInventoryMock: vi.fn(),
  fetchMovementsMock: vi.fn(),
  createMovementMock: vi.fn(),
  showFeedbackMock: vi.fn(),
  confirmFeedbackMock: vi.fn(),
}))

vi.mock('@/features/adminDashboard/api', () => ({
  fetchStockAlerts: fetchStockAlertsMock,
  fetchInventoryAnalytics: fetchAnalyticsMock,
}))

vi.mock('@/features/adminProducts/subresourcesApi', () => ({
  fetchAdminInventory: fetchInventoryMock,
  fetchAdminInventoryMovements: fetchMovementsMock,
  createAdminInventoryMovement: createMovementMock,
}))

vi.mock('@/context/feedbackContext', () => ({
  useFeedback: () => ({
    showFeedback: showFeedbackMock,
    confirmFeedback: confirmFeedbackMock,
  }),
}))

const summaryResponse: StockAlertsResponse = {
  summary: {
    inStock: 5,
    lowStock: 2,
    outOfStock: 1,
    total: 8,
    totalOnHand: 120,
    totalReserved: 15,
    totalAvailable: 105,
    stockPurchaseValueUsd: '2450.00',
    potentialSalesValueUsd: '3900.00',
    missingPurchaseCostCount: 0,
    missingPurchaseCostOnHandUnits: 0,
  },
  items: [
    {
      variantId: 'var-1',
      productId: 'prod-1',
      productName: 'Alpha Product',
      productImage: null,
      sku: 'SKU-RED',
      color: 'Red',
      size: 'M',
      quantity: 5,
      reservedQuantity: 1,
      available: 4,
      status: 'LOW_STOCK',
    },
    {
      variantId: 'var-2',
      productId: 'prod-1',
      productName: 'Alpha Product',
      productImage: null,
      sku: 'SKU-BLUE',
      color: 'Blue',
      size: 'L',
      quantity: 20,
      reservedQuantity: 0,
      available: 20,
      status: 'IN_STOCK',
    },
  ],
  pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
}

const analyticsResponse: InventoryAnalyticsResponse = {
  rangeDays: 30,
  trend: [
    { date: '2026-04-01', inQuantity: 10, outQuantity: 3 },
    { date: '2026-04-02', inQuantity: 0, outQuantity: 5 },
  ],
  topVariants: [
    {
      variantId: 'var-1',
      productId: 'prod-1',
      productName: 'Alpha Product',
      sku: 'SKU-RED',
      inQuantity: 10,
      outQuantity: 8,
      totalQuantity: 18,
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
  fetchAnalyticsMock.mockReset()
  fetchInventoryMock.mockReset()
  fetchMovementsMock.mockReset()
  createMovementMock.mockReset()
  showFeedbackMock.mockReset()
  confirmFeedbackMock.mockReset()

  fetchStockAlertsMock.mockResolvedValue(summaryResponse)
  fetchAnalyticsMock.mockResolvedValue(analyticsResponse)
  fetchInventoryMock.mockResolvedValue(inventory)
  fetchMovementsMock.mockResolvedValue(emptyHistory)
  confirmFeedbackMock.mockResolvedValue(true)
})

describe('InventoryManagement', () => {
  it('renders dashboard header, KPI cards, and inventory table', async () => {
    renderPage()

    expect(screen.getByRole('heading', { name: 'Inventory Management' })).toBeTruthy()
    expect(
      screen.getByText('Monitor stock levels, track inventory movements, and manage product availability.'),
    ).toBeTruthy()

    await waitFor(() => expect(within(screen.getByRole('group', { name: 'Total on hand' })).getByText('120')).toBeTruthy())
    expect(within(screen.getByRole('group', { name: 'Total reserved' })).getByText('15')).toBeTruthy()
    expect(within(screen.getByRole('group', { name: 'Available stock' })).getByText('105')).toBeTruthy()
    expect(within(screen.getByRole('group', { name: 'Low stock variants' })).getByText('2')).toBeTruthy()
    expect(within(screen.getByRole('group', { name: 'Out of stock variants' })).getByText('1')).toBeTruthy()

    expect(await screen.findByText('SKU-RED')).toBeTruthy()
    expect(screen.getByText('SKU-BLUE')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Stock movement trend' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Stock distribution' })).toBeTruthy()
  })

  it('filters the inventory table by search and stock status', async () => {
    renderPage()
    await screen.findByText('SKU-RED')

    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'blue' } })
    await waitFor(() =>
      expect(fetchStockAlertsMock).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'blue', page: 1 }),
        expect.any(AbortSignal),
      ),
    )

    fireEvent.change(screen.getByLabelText('Stock status'), { target: { value: 'low' } })
    await waitFor(() =>
      expect(fetchStockAlertsMock).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'low', page: 1 }),
        expect.any(AbortSignal),
      ),
    )
  })

  it('opens inventory details and loads movements for the selected variant', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /View inventory details for Alpha Product SKU-RED/i }))

    expect(await screen.findByText('Physical stock')).toBeTruthy()
    expect(screen.getByText('Reserved stock')).toBeTruthy()
    expect(screen.getByText('Available stock')).toBeTruthy()

    await waitFor(() =>
      expect(fetchInventoryMock).toHaveBeenCalledWith('prod-1', 'var-1', expect.any(AbortSignal)),
    )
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

  it('records a stock in movement and refreshes inventory data', async () => {
    createMovementMock.mockResolvedValue({
      movement,
      inventory: { ...inventory, quantity: 10, available: 9 },
    })

    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /View inventory details for Alpha Product SKU-RED/i }))
    await screen.findByText('Physical stock')
    await screen.findByText('No stock movements yet')
    fetchMovementsMock.mockResolvedValue(historyWithMovement)

    fireEvent.click(screen.getByRole('button', { name: /Stock in/ }))
    const form = screen.getByRole('form', { name: 'Stock in form' })
    fireEvent.change(within(form).getByLabelText(/Quantity/), { target: { value: '5' } })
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
      expect(showFeedbackMock).toHaveBeenCalledWith(expect.objectContaining({ type: 'success' })),
    )
    await waitFor(() => expect(fetchInventoryMock.mock.calls.length).toBeGreaterThanOrEqual(2))
    expect(await screen.findByText('delivery arrived')).toBeTruthy()
  })
})
