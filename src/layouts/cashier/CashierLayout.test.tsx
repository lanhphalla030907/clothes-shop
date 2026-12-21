import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CashierLayout } from './CashierLayout'

const logoutMock = vi.fn()

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'cashier-1',
      firstName: 'Sokha',
      lastName: 'Dara',
      email: 'sokha@lomor.test',
      role: 'CASHIER',
    },
    isAuthenticated: true,
    logout: logoutMock,
  }),
  displayName: (u: { firstName?: string; lastName?: string } | null) =>
    [u?.firstName, u?.lastName].filter(Boolean).join(' '),
}))

vi.mock('@/features/storeSettings/useStoreSettings', () => ({
  useStoreSettings: () => ({
    settings: {
      storeName: 'LOMOR',
      storeLogoUrl: '/lomor-logo.png',
      currency: 'USD',
      usdToKhrRate: '4100',
    },
  }),
}))

vi.mock('@/features/notifications/NotificationCenter', () => ({
  NotificationCenter: () => <button type="button">Notifications</button>,
}))

describe('CashierLayout', () => {
  afterEach(() => {
    cleanup()
    logoutMock.mockReset()
  })

  it('renders required sidebar links, LOMOR branding, cashier badge, notifications, and logout', () => {
    render(
      <MemoryRouter initialEntries={['/cashier']}>
        <Routes>
          <Route path="/cashier" element={<CashierLayout />}>
            <Route index element={<div>Dashboard Content</div>} />
          </Route>
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe('/cashier')
    expect(screen.getByRole('link', { name: 'Point of Sale' }).getAttribute('href')).toBe('/admin/pos')
    expect(screen.getByRole('link', { name: 'Sales History' }).getAttribute('href')).toBe('/cashier/sales')
    expect(screen.getByRole('link', { name: 'My Profile' }).getAttribute('href')).toBe('/cashier/profile')

    expect(screen.getAllByAltText('LOMOR').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Sokha Dara').length).toBeGreaterThan(0)
    expect(screen.getAllByText('CASHIER').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy()
    expect(screen.getByText('Dashboard Content')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))
    expect(logoutMock).toHaveBeenCalledTimes(1)
  })
})
