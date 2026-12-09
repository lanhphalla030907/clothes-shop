import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InventoryMovementPanel } from './InventoryMovementPanel'
import type { Inventory, InventoryMovement, InventoryMovementListResponse } from '@/types/api'
import { ApiError } from '@/lib/api/errors'

const { createMovementMock, fetchMovementsMock, showFeedbackMock, confirmFeedbackMock } = vi.hoisted(() => ({
  createMovementMock: vi.fn(),
  fetchMovementsMock: vi.fn(),
  showFeedbackMock: vi.fn(),
  confirmFeedbackMock: vi.fn(),
}))

vi.mock('@/features/adminProducts/subresourcesApi', () => ({
  createAdminInventoryMovement: createMovementMock,
  fetchAdminInventoryMovements: fetchMovementsMock,
}))

vi.mock('@/context/feedbackContext', () => ({
  useFeedback: () => ({
    showFeedback: showFeedbackMock,
    confirmFeedback: confirmFeedbackMock,
  }),
}))

const inventory: Inventory = {
  id: 'inv-1',
  variantId: 'var-1',
  quantity: 10,
  reservedQuantity: 3,
  available: 7,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const movement: InventoryMovement = {
  id: 'mov-1',
  inventoryId: 'inv-1',
  variantId: 'var-1',
  productId: 'prod-1',
  movementType: 'IN' as const,
  quantity: 5,
  previousPhysicalQuantity: 10,
  newPhysicalQuantity: 15,
  previousReservedQuantity: 3,
  reason: 'RESTOCK' as const,
  note: 'test note',
  createdByAdmin: { id: 'admin-1', name: 'Admin User', email: 'admin@example.com' },
  createdAt: '2026-01-02T10:00:00.000Z',
}

function makeList(items = [movement], page = 1, totalPages = 1, total = items.length): InventoryMovementListResponse {
  return { items, page, limit: 10, total, totalPages }
}

beforeEach(() => {
  cleanup()
  createMovementMock.mockReset()
  fetchMovementsMock.mockReset()
  showFeedbackMock.mockReset()
  confirmFeedbackMock.mockReset()
  confirmFeedbackMock.mockResolvedValue(true)
})

describe('InventoryMovementPanel', () => {
  it('shows loading then empty movement history', async () => {
    let resolve!: (v: InventoryMovementListResponse) => void
    fetchMovementsMock.mockImplementation(() => new Promise((r) => { resolve = r }))
    render(<InventoryMovementPanel productId="prod-1" variantId="var-1" inventory={inventory} onChanged={vi.fn()} />)

    expect(screen.getByText('Loading movement history')).toBeTruthy()
    resolve(makeList([], 1, 1, 0))
    expect(await screen.findByText('No stock movements yet')).toBeTruthy()
  })

  it('renders movement history and paginates', async () => {
    fetchMovementsMock
      .mockResolvedValueOnce(makeList([movement], 1, 2, 11))
      .mockResolvedValueOnce(makeList([{ ...movement, id: 'mov-2', note: null }], 2, 2, 11))

    render(<InventoryMovementPanel productId="prod-1" variantId="var-1" inventory={inventory} onChanged={vi.fn()} />)

    expect(await screen.findByText('test note')).toBeTruthy()
    expect(screen.getByText('Admin User')).toBeTruthy()
    expect(screen.getByText('Page 1 of 2 · 11 movements')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))

    await waitFor(() => {
      expect(fetchMovementsMock).toHaveBeenLastCalledWith('prod-1', 'var-1', { page: 2, limit: 10 }, expect.any(AbortSignal))
    })
    expect(await screen.findByText('Page 2 of 2 · 11 movements')).toBeTruthy()
  })

  it('validates stock in form and shows correct reason options', async () => {
    fetchMovementsMock.mockResolvedValue(makeList([], 1, 1, 0))

    render(<InventoryMovementPanel productId="prod-1" variantId="var-1" inventory={inventory} onChanged={vi.fn()} />)
    await screen.findByText('No stock movements yet')

    fireEvent.click(screen.getAllByRole('button', { name: /Stock in/i })[0])
    const form = screen.getByRole('form', { name: 'Stock in form' })
    const reason = within(form).getByLabelText(/Reason/)
    const options = within(reason).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Restock', 'Supplier receipt', 'Return to stock', 'Manual correction', 'Adjustment', 'Other'])

    fireEvent.submit(form)
    expect(await within(form).findByText('Quantity is required.')).toBeTruthy()
    expect(createMovementMock).not.toHaveBeenCalled()
  })

  it('validates stock out form and blocks reducing below reserved', async () => {
    fetchMovementsMock.mockResolvedValue(makeList([], 1, 1, 0))

    render(<InventoryMovementPanel productId="prod-1" variantId="var-1" inventory={inventory} onChanged={vi.fn()} />)
    await screen.findByText('No stock movements yet')

    fireEvent.click(screen.getAllByRole('button', { name: /Stock out/i })[0])
    const form = screen.getByRole('form', { name: 'Stock out form' })
    const reason = within(form).getByLabelText(/Reason/)
    const options = within(reason).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Damage', 'Loss', 'Manual correction', 'Adjustment', 'Other'])

    fireEvent.change(within(form).getByLabelText(/Quantity/), { target: { value: '8' } }) // 10-8 = 2 < reserved 3
    fireEvent.change(reason, { target: { value: 'DAMAGE' } })
    fireEvent.submit(form)

    expect(await within(form).findByText('Stock out would reduce physical quantity below reserved (3).')).toBeTruthy()
    expect(confirmFeedbackMock).not.toHaveBeenCalled()
    expect(createMovementMock).not.toHaveBeenCalled()
  })

  it('submits successful movement, refreshes summary/history, and clears form', async () => {
    const onChanged = vi.fn()
    fetchMovementsMock
      .mockResolvedValueOnce(makeList([], 1, 1, 0)) // initial
      .mockResolvedValueOnce(makeList([movement], 1, 1, 1)) // after success refetch

    createMovementMock.mockResolvedValue({
      movement,
      inventory: { ...inventory, quantity: 15, available: 12 },
    })

    render(<InventoryMovementPanel productId="prod-1" variantId="var-1" inventory={inventory} onChanged={onChanged} />)
    await screen.findByText('No stock movements yet')

    fireEvent.click(screen.getAllByRole('button', { name: /Stock in/i })[0])
    const form = screen.getByRole('form', { name: 'Stock in form' })
    fireEvent.change(within(form).getByLabelText(/Quantity/), { target: { value: '5' } })
    fireEvent.change(within(form).getByLabelText(/Reason/), { target: { value: 'RESTOCK' } })
    fireEvent.change(within(form).getByLabelText(/Note \(optional\)/), { target: { value: 'test note' } })
    fireEvent.submit(form)

    await waitFor(() => expect(confirmFeedbackMock).toHaveBeenCalled())
    await waitFor(() => {
      expect(createMovementMock).toHaveBeenCalledWith('prod-1', 'var-1', {
        movementType: 'IN',
        quantity: 5,
        reason: 'RESTOCK',
        note: 'test note',
      })
    })

    await waitFor(() => expect(onChanged).toHaveBeenCalled())
    expect(showFeedbackMock).toHaveBeenCalledWith(expect.objectContaining({ type: 'success' }))
    // form closed
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Stock in form' })).toBeNull())
    // history refreshed
    expect(await screen.findByText('test note')).toBeTruthy()
  })

  it('shows backend error and does not change displayed stock on failure', async () => {
    const onChanged = vi.fn()
    fetchMovementsMock.mockResolvedValue(makeList([], 1, 1, 0))
    createMovementMock.mockRejectedValue(new ApiError('Stock out would reduce physical stock below reserved quantity', { kind: 'conflict', status: 409 }))

    render(<InventoryMovementPanel productId="prod-1" variantId="var-1" inventory={inventory} onChanged={onChanged} />)
    await screen.findByText('No stock movements yet')

    // summary shows original stock
    expect(screen.getAllByText('10').length).toBeGreaterThan(0)
    expect(screen.getAllByText('7').length).toBeGreaterThan(0)

    fireEvent.click(screen.getAllByRole('button', { name: /Stock out/i })[0])
    const form = screen.getByRole('form', { name: 'Stock out form' })
    fireEvent.change(within(form).getByLabelText(/Quantity/), { target: { value: '1' } })
    fireEvent.change(within(form).getByLabelText(/Reason/), { target: { value: 'DAMAGE' } })
    fireEvent.submit(form)

    expect(await within(form).findByText('Stock out would reduce physical stock below reserved quantity')).toBeTruthy()
    expect(onChanged).not.toHaveBeenCalled()
    // displayed stock unchanged
    expect(screen.getAllByText('10').length).toBeGreaterThan(0)
  })
})
