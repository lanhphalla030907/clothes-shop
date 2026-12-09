import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './AdminLayout'

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'admin-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      role: 'ADMIN',
    },
    logout: vi.fn(),
  }),
  displayName: (user: { firstName: string; lastName: string } | null) =>
    user === null ? '' : `${user.firstName} ${user.lastName}`.trim(),
}))

vi.mock('@/features/notifications/NotificationCenter', () => ({
  NotificationCenter: () => null,
}))

const renderAdminLayout = (initialPath: string) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="inventory" element={<div>Inventory page</div>} />
          <Route path="products" element={<div>Products page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  cleanup()
})

describe('AdminLayout inventory navigation', () => {
  it('links to /admin/inventory and marks it active on the inventory route', () => {
    renderAdminLayout('/admin/inventory')

    const inventoryLinks = screen.getAllByRole('link', { name: /Inventory/ })
    expect(inventoryLinks).toHaveLength(1)
    expect(inventoryLinks[0]?.getAttribute('href')).toBe('/admin/inventory')
    expect(inventoryLinks[0]?.getAttribute('aria-current')).toBe('page')
  })

  it('renders the Inventory item in the mobile navigation too', () => {
    renderAdminLayout('/admin/inventory')

    fireEvent.click(
      screen.getByRole('button', { name: 'Open admin navigation' }),
    )

    const inventoryLinks = screen.getAllByRole('link', { name: /Inventory/ })
    expect(inventoryLinks).toHaveLength(2)
    expect(
      inventoryLinks.every(
        (link) => link.getAttribute('href') === '/admin/inventory',
      ),
    ).toBe(true)
  })

  it('does not mark Inventory active on another admin route', () => {
    renderAdminLayout('/admin/products')

    const inventoryLink = screen.getByRole('link', { name: /Inventory/ })
    expect(inventoryLink.getAttribute('aria-current')).toBeNull()
  })
})
