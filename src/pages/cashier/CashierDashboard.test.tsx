import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CashierDashboardResponse, CashierSaleDetail } from '@/types/api'
import CashierDashboard from './CashierDashboard'

const { fetchDashboardMock, fetchSaleDetailMock } = vi.hoisted(() => ({
  fetchDashboardMock: vi.fn(),
  fetchSaleDetailMock: vi.fn(),
}))

vi.mock('@/features/cashier/api', () => ({
  fetchCashierDashboard: fetchDashboardMock,
  fetchCashierSaleDetail: fetchSaleDetailMock,
}))

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts')
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 260 }}>{children}</div>
    ),
  }
})

const sampleDashboard: CashierDashboardResponse = {
  timezone: 'Asia/Phnom_Penh',
  from: '2026-12-14',
  to: '2026-12-20',
  today: {
    date: '2026-12-20',
    currencies: [
      { currency: 'USD', totalAmount: '125.50', transactionCount: 3, itemCount: 5 },
      { currency: 'KHR', totalAmount: '410000.00', transactionCount: 2, itemCount: 3 },
    ],
    methods: [
      { currency: 'USD', method: 'CASH', count: 2, amount: '80.00' },
      { currency: 'USD', method: 'QR_CODE', count: 1, amount: '45.50' },
      { currency: 'KHR', method: 'CASH', count: 1, amount: '205000.00' },
      { currency: 'KHR', method: 'QR_CODE', count: 1, amount: '205000.00' },
    ],
  },
  dailySales: [
    { date: '2026-12-20', currency: 'USD', totalAmount: '125.50', transactionCount: 3 },
    { date: '2026-12-20', currency: 'KHR', totalAmount: '410000.00', transactionCount: 2 },
  ],
  paymentMethods: [
    { currency: 'USD', method: 'CASH', count: 2, amount: '80.00' },
    { currency: 'USD', method: 'QR_CODE', count: 1, amount: '45.50' },
    { currency: 'KHR', method: 'CASH', count: 1, amount: '205000.00' },
    { currency: 'KHR', method: 'QR_CODE', count: 1, amount: '205000.00' },
  ],
  recentTransactions: [
    {
      orderId: 'order-1',
      orderNumber: 'ORD-20261220-001',
      transactionId: 'PS261220100000AAA111',
      dateTime: '2026-12-20T03:00:00.000Z',
      paymentMethod: 'QR_CODE',
      currency: 'USD',
      totalAmount: '45.50',
      itemCount: 2,
      status: 'DELIVERED',
    },
    {
      orderId: 'order-2',
      orderNumber: 'ORD-20261220-002',
      transactionId: 'PS261220100500BBB222',
      dateTime: '2026-12-20T03:05:00.000Z',
      paymentMethod: 'CASH',
      currency: 'KHR',
      totalAmount: '205000.00',
      itemCount: 1,
      status: 'DELIVERED',
    },
  ],
}

const sampleDetail: CashierSaleDetail = {
  ...sampleDashboard.recentTransactions[0],
  subtotal: '45.50',
  discountAmount: '0.00',
  shippingFee: '0.00',
  provider: 'ABA',
  providerReference: 'ABA-REF-777',
  paidAt: '2026-12-20T03:00:00.000Z',
  items: [
    {
      productName: 'Linen Overshirt',
      sku: 'LIN-OS-BLK-M',
      options: [{ optionName: 'Size', optionValue: 'M' }],
      quantity: 2,
      unitPrice: '22.75',
      lineTotal: '45.50',
    },
  ],
}

describe('CashierDashboard', () => {
  beforeEach(() => {
    fetchDashboardMock.mockReset()
    fetchSaleDetailMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders separate USD and KHR summary cards, analytics, and recent transactions from backend data', async () => {
    fetchDashboardMock.mockResolvedValue(sampleDashboard)
    fetchSaleDetailMock.mockResolvedValue(sampleDetail)

    render(
      <MemoryRouter>
        <CashierDashboard />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getAllByText('$125.50').length).toBeGreaterThan(0))
    expect(screen.getByText('KHR 410,000')).toBeTruthy()
    expect(screen.getByText('5')).toBeTruthy()
    expect(screen.getAllByText('$80.00').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('$45.50').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('KHR 205,000').length).toBeGreaterThanOrEqual(2)

    expect(screen.getAllByText('PS261220100000AAA111').length).toBeGreaterThan(0)
    expect(screen.getAllByText('PS261220100500BBB222').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /open point of sale/i }).getAttribute('href')).toBe('/admin/pos')

    // Switch analytics currency to KHR
    fireEvent.click(screen.getByRole('button', { name: 'KHR' }))
    expect(screen.getByText('Daily Sales (KHR)')).toBeTruthy()
    expect(screen.getByText('Payment Method Breakdown (KHR)')).toBeTruthy()

    // Open transaction detail modal
    fireEvent.click(screen.getAllByRole('button', { name: /view/i })[0])
    await waitFor(() => expect(screen.getByText('ABA-REF-777')).toBeTruthy())
    expect(screen.getByText('Linen Overshirt')).toBeTruthy()
  })

  it('renders error state with retry when dashboard fetch fails', async () => {
    fetchDashboardMock.mockRejectedValueOnce(new Error('Network error'))

    render(
      <MemoryRouter>
        <CashierDashboard />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()
  })
})
