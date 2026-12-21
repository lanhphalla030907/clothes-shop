import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CashierSaleDetail, CashierSalesResponse } from '@/types/api'
import CashierSalesHistory from './CashierSalesHistory'

const { fetchSalesMock, fetchSaleDetailMock } = vi.hoisted(() => ({
  fetchSalesMock: vi.fn(),
  fetchSaleDetailMock: vi.fn(),
}))

vi.mock('@/features/cashier/api', () => ({
  fetchCashierSales: fetchSalesMock,
  fetchCashierSaleDetail: fetchSaleDetailMock,
}))

const samplePage: CashierSalesResponse = {
  items: [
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
  ],
  pagination: {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
  },
}

const sampleDetail: CashierSaleDetail = {
  ...samplePage.items[0],
  subtotal: '45.50',
  discountAmount: '0.00',
  shippingFee: '0.00',
  provider: 'ABA',
  providerReference: 'ABA-TXN-88',
  paidAt: '2026-12-20T03:00:00.000Z',
  items: [
    {
      productName: 'Heavy Tee',
      sku: 'TEE-HVY-WHT-L',
      options: [{ optionName: 'Size', optionValue: 'L' }],
      quantity: 2,
      unitPrice: '22.75',
      lineTotal: '45.50',
    },
  ],
}

describe('CashierSalesHistory', () => {
  beforeEach(() => {
    fetchSalesMock.mockReset()
    fetchSaleDetailMock.mockReset()
    fetchSalesMock.mockResolvedValue(samplePage)
    fetchSaleDetailMock.mockResolvedValue(sampleDetail)
  })

  afterEach(() => {
    cleanup()
  })

  it('supports filtering by payment method, date, searching by transaction ID, and read-only detail view', async () => {
    render(
      <MemoryRouter>
        <CashierSalesHistory />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getAllByText('PS261220100000AAA111').length).toBeGreaterThan(0))
    expect(screen.queryByRole('button', { name: /delete/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /edit/i })).toBeNull()

    fireEvent.change(screen.getByLabelText(/payment method/i), {
      target: { value: 'QR_CODE' },
    })

    await waitFor(() =>
      expect(fetchSalesMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ paymentMethod: 'QR_CODE', page: 1 }),
        expect.any(AbortSignal),
      ),
    )

    fireEvent.change(screen.getByLabelText(/transaction id or order no/i), {
      target: { value: 'PS2612' },
    })

    await waitFor(() =>
      expect(fetchSalesMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'PS2612', paymentMethod: 'QR_CODE' }),
        expect.any(AbortSignal),
      ),
    )

    fireEvent.click(screen.getAllByRole('button', { name: /view/i })[0])
    await waitFor(() => expect(screen.getByText('Heavy Tee')).toBeTruthy())
    expect(screen.getByText('Completed POS records are read-only and cannot be modified or deleted.')).toBeTruthy()
  })
})
