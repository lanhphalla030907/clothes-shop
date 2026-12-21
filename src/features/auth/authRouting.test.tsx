import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireAdminRoute } from '@/app/adminGuard'
import { RequireCashierRoute } from '@/app/cashierGuard'
import { RequireAuth, RequireDeliveryStaffRoute } from '@/app/guards'
import { RequirePosAccess } from '@/app/posGuard'
import { AccountMenu } from '@/components/layout/AccountMenu'
import Login from '@/pages/public/Login'
import {
  clearAccessToken,
  readAccessToken,
  writeAccessToken,
} from '@/lib/api/session'
import { AuthProvider } from './AuthProvider'
import type { AuthUser, Role } from './authTypes'
import { useAuth } from './useAuth'

vi.mock('@/context/feedbackContext', () => ({
  useFeedback: () => ({
    showFeedback: vi.fn(),
    confirmFeedback: vi.fn(),
  }),
}))

const SESSION_KEY = 'ctrl.session.v1'

const makeUser = (role: Role): AuthUser => ({
  id: '75a28c31-1124-4439-840a-48182a0fba7d',
  firstName: 'Land',
  lastName: 'Phalll',
  email: 'landphalll@gmail.com',
  phone: null,
  status: 'ACTIVE',
  role,
  emailVerifiedAt: null,
  lastLoginAt: null,
  createdAt: '2026-10-28T15:56:25.825Z',
  updatedAt: '2026-10-29T04:38:12.718Z',
})

/** The subset of `Response` the transport uses. */
const jsonResponse = (body: unknown, status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  }) as Response

const seedSession = (accessToken: string): void => {
  writeAccessToken(accessToken, 3600)
}

/** A token whose payload claims CUSTOMER, as one issued before a promotion would. */
const staleCustomerToken = (): string =>
  `header.${window.btoa(JSON.stringify({ sub: makeUser('CUSTOMER').id, role: 'CUSTOMER' }))}.signature`

type FetchOptions = {
  /** What the login response says, deliberately allowed to disagree with `/auth/me`. */
  loginRole?: Role
  /** What `/auth/me` says. This is the authority the app must use. */
  meRole?: Role
  /** Replaces the `/auth/me` response when a test needs to control its timing. */
  me?: () => Promise<Response>
  /** Replaces the /auth/refresh response for bootstrap tests. */
  refresh?: () => Promise<Response>
}

const installFetch = ({ loginRole = 'CUSTOMER', meRole = 'CUSTOMER', me, refresh }: FetchOptions = {}) => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)

    if (url.endsWith('/auth/login')) {
      return jsonResponse({
        accessToken: 'new-access-token',
        expiresIn: '15m',
        user: makeUser(loginRole),
      })
    }

    if (url.endsWith('/auth/me')) {
      return me === undefined ? jsonResponse(makeUser(meRole)) : me()
    }

    if (url.endsWith('/auth/refresh')) {
      return refresh === undefined
        ? jsonResponse({ statusCode: 401, message: 'Invalid refresh session', code: 'INVALID_REFRESH_SESSION' }, 401)
        : refresh()
    }

    if (url.endsWith('/auth/logout')) return jsonResponse(null, 204)

    throw new Error(`Unexpected request in test: ${url}`)
  })

  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const renderWithRouter = (ui: ReactNode, initialEntries: string[] = ['/']) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  )

const renderLogin = (initialEntry = '/login') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<div>admin-landing</div>} />
          <Route path="/admin/products" element={<div>admin-products</div>} />
          <Route path="/account" element={<div>customer-landing</div>} />
          <Route path="/account/orders" element={<div>customer-orders</div>} />
          <Route path="/delivery" element={<div>delivery-landing</div>} />
          <Route path="/cashier" element={<div>cashier-landing</div>} />
          <Route path="/admin/pos" element={<div>pos-landing</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )

const submitCredentials = () => {
  fireEvent.change(screen.getByLabelText(/^Email/), {
    target: { value: 'landphalll@gmail.com' },
  })
  fireEvent.change(screen.getByLabelText(/^Password/), {
    target: { value: 'correct-horse-battery-staple' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

function AuthProbe() {
  const { user, isInitializing, logout } = useAuth()

  return (
    <div>
      <span data-testid="role">{user?.role ?? 'NONE'}</span>
      <span data-testid="initializing">{String(isInitializing)}</span>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  )
}

beforeEach(() => {
  clearAccessToken()
  window.localStorage.clear()
  document.cookie = 'lomor_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  clearAccessToken()
  window.localStorage.clear()
})

describe('login routing', () => {
  it('sends an ADMIN to the admin landing screen even when the login body is stale', async () => {
    // The login response carries CUSTOMER; `/auth/me` is the authority and
    // reports the promoted role. The app must follow `/auth/me`.
    installFetch({ loginRole: 'CUSTOMER', meRole: 'ADMIN' })
    renderLogin()

    submitCredentials()

    await waitFor(() => expect(screen.getByText('admin-landing')).toBeTruthy())
    expect(screen.queryByText('customer-landing')).toBeNull()
  })

  it('sends a CUSTOMER to the customer landing screen even when the login body is stale', async () => {
    installFetch({ loginRole: 'ADMIN', meRole: 'CUSTOMER' })
    renderLogin()

    submitCredentials()

    await waitFor(() => expect(screen.getByText('customer-landing')).toBeTruthy())
    expect(screen.queryByText('admin-landing')).toBeNull()
  })

  it('sends DELIVERY_STAFF to the delivery landing screen', async () => {
    installFetch({ loginRole: 'CUSTOMER', meRole: 'DELIVERY_STAFF' })
    renderLogin()

    submitCredentials()

    await waitFor(() => expect(screen.getByText('delivery-landing')).toBeTruthy())
    expect(screen.queryByText('customer-landing')).toBeNull()
  })

  it('preserves an intended admin destination for an ADMIN', async () => {
    installFetch({ meRole: 'ADMIN' })
    renderLogin('/login?from=%2Fadmin%2Fproducts')

    submitCredentials()

    await waitFor(() => expect(screen.getByText('admin-products')).toBeTruthy())
  })

  it('does not return an ADMIN to the customer dashboard through ?from=', async () => {
    installFetch({ meRole: 'ADMIN' })
    renderLogin('/login?from=%2Faccount')

    submitCredentials()

    await waitFor(() => expect(screen.getByText('admin-landing')).toBeTruthy())
    expect(screen.queryByText('customer-landing')).toBeNull()
  })

  it('does not let a CUSTOMER reach an admin destination through ?from=', async () => {
    installFetch({ meRole: 'CUSTOMER' })
    renderLogin('/login?from=%2Fadmin%2Fproducts')

    submitCredentials()

    await waitFor(() => expect(screen.getByText('customer-landing')).toBeTruthy())
    expect(screen.queryByText('admin-products')).toBeNull()
  })

  it('sends CASHIER to /cashier after login and blocks ?from=/admin', async () => {
    installFetch({ loginRole: 'CUSTOMER', meRole: 'CASHIER' })
    renderLogin('/login?from=%2Fadmin')

    submitCredentials()

    await waitFor(() => expect(screen.getByText('cashier-landing')).toBeTruthy())
    expect(screen.queryByText('admin-landing')).toBeNull()
  })

  it('preserves /admin/pos for CASHIER via ?from=', async () => {
    installFetch({ meRole: 'CASHIER' })
    renderLogin('/login?from=%2Fadmin%2Fpos')

    submitCredentials()

    await waitFor(() => expect(screen.getByText('pos-landing')).toBeTruthy())
  })
})

describe('cashier route guard', () => {
  it('allows CASHIER and ADMIN into /cashier, and redirects CUSTOMER and DELIVERY_STAFF', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'CASHIER' })

    const { unmount } = renderWithRouter(
      <Routes>
        <Route path="/cashier" element={<RequireCashierRoute />}>
          <Route index element={<div>cashier-home</div>} />
        </Route>
        <Route path="/admin" element={<RequireAdminRoute />}>
          <Route index element={<div>admin-home</div>} />
        </Route>
        <Route path="/admin/pos" element={<RequirePosAccess />}>
          <Route index element={<div>pos-home</div>} />
        </Route>
      </Routes>,
      ['/cashier'],
    )

    await waitFor(() => expect(screen.getByText('cashier-home')).toBeTruthy())
    unmount()

    // CASHIER cannot access /admin
    renderWithRouter(
      <Routes>
        <Route path="/admin" element={<RequireAdminRoute />}>
          <Route index element={<div>admin-home</div>} />
        </Route>
      </Routes>,
      ['/admin'],
    )
    await waitFor(() => expect(screen.getByText(/This area is for administrators/i)).toBeTruthy())
    expect(screen.queryByText('admin-home')).toBeNull()

    cleanup()
    vi.unstubAllGlobals()
    clearAccessToken()
    seedSession('stored-token')
    installFetch({ meRole: 'CUSTOMER' })

    // CUSTOMER cannot access /cashier
    renderWithRouter(
      <Routes>
        <Route path="/cashier" element={<RequireCashierRoute />}>
          <Route index element={<div>cashier-home</div>} />
        </Route>
        <Route path="/account" element={<div>customer-home</div>} />
      </Routes>,
      ['/cashier'],
    )
    await waitFor(() => expect(screen.getByText('customer-home')).toBeTruthy())
    expect(screen.queryByText('cashier-home')).toBeNull()

    cleanup()
    vi.unstubAllGlobals()
    clearAccessToken()
    seedSession('stored-token')
    installFetch({ meRole: 'ADMIN' })

    // ADMIN can access /cashier
    renderWithRouter(
      <Routes>
        <Route path="/cashier" element={<RequireCashierRoute />}>
          <Route index element={<div>cashier-home</div>} />
        </Route>
      </Routes>,
      ['/cashier'],
    )
    await waitFor(() => expect(screen.getByText('cashier-home')).toBeTruthy())
  })
})

describe('authoritative identity', () => {
  it('uses /auth/me rather than a stale CUSTOMER claim in a stored token', async () => {
    seedSession(staleCustomerToken())
    installFetch({ meRole: 'ADMIN' })

    renderWithRouter(<AuthProbe />)

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('ADMIN'))
  })

  it('clears a stored session that /auth/me rejects with 401', async () => {
    seedSession('expired-token')
    installFetch({ me: async () => jsonResponse({ message: 'Unauthorized' }, 401) })

    renderWithRouter(<AuthProbe />)

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('NONE'))
    await waitFor(() =>
      expect(screen.getByTestId('initializing').textContent).toBe('false'),
    )
    expect(readAccessToken()).toBeNull()
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('does not show the form or redirect while /auth/me is still loading', async () => {
    seedSession('stored-token')

    let resolveMe!: (response: Response) => void
    const pendingMe = new Promise<Response>((resolve) => {
      resolveMe = resolve
    })
    installFetch({ me: () => pendingMe })

    renderLogin()

    expect(screen.getByText('Loading')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull()
    expect(screen.queryByText('admin-landing')).toBeNull()
    expect(screen.queryByText('customer-landing')).toBeNull()

    await act(async () => {
      resolveMe(jsonResponse(makeUser('ADMIN')))
    })

    await waitFor(() => expect(screen.getByText('admin-landing')).toBeTruthy())
  })
})

describe('route guards', () => {
  it('redirects an unauthenticated visitor from a protected route to sign in', async () => {
    renderWithRouter(
      <Routes>
        <Route path="/account" element={<RequireAuth />}>
          <Route index element={<div>customer-home</div>} />
        </Route>
        <Route path="/login" element={<div>login-screen</div>} />
      </Routes>,
      ['/account'],
    )

    await waitFor(() => expect(screen.getByText('login-screen')).toBeTruthy())
    expect(screen.queryByText('customer-home')).toBeNull()
  })

  it('blocks a CUSTOMER from the admin route', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'CUSTOMER' })

    renderWithRouter(
      <Routes>
        <Route path="/admin" element={<RequireAdminRoute />}>
          <Route index element={<div>admin-home</div>} />
        </Route>
      </Routes>,
      ['/admin'],
    )

    await waitFor(() =>
      expect(screen.getByText('This area is for administrators')).toBeTruthy(),
    )
    expect(screen.queryByText('admin-home')).toBeNull()
  })

  it('allows an ADMIN through the admin route', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'ADMIN' })

    renderWithRouter(
      <Routes>
        <Route path="/admin" element={<RequireAdminRoute />}>
          <Route index element={<div>admin-home</div>} />
        </Route>
      </Routes>,
      ['/admin'],
    )

    await waitFor(() => expect(screen.getByText('admin-home')).toBeTruthy())
  })

  it('blocks CASHIER from the dedicated collected-revenue page', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'CASHIER' })

    renderWithRouter(
      <Routes>
        <Route path="/admin" element={<RequireAdminRoute />}>
          <Route
            path="collected-revenue"
            element={<div>collected-revenue-page</div>}
          />
        </Route>
      </Routes>,
      ['/admin/collected-revenue'],
    )

    await waitFor(() =>
      expect(screen.getByText('This area is for administrators')).toBeTruthy(),
    )
    expect(screen.queryByText('collected-revenue-page')).toBeNull()
  })

  it('allows an ADMIN to reach the dedicated collected-revenue page', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'ADMIN' })

    renderWithRouter(
      <Routes>
        <Route path="/admin" element={<RequireAdminRoute />}>
          <Route
            path="collected-revenue"
            element={<div>collected-revenue-page</div>}
          />
        </Route>
      </Routes>,
      ['/admin/collected-revenue'],
    )

    await waitFor(() =>
      expect(screen.getByText('collected-revenue-page')).toBeTruthy(),
    )
  })

  it('blocks DELIVERY_STAFF from the admin route', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'DELIVERY_STAFF' })

    renderWithRouter(
      <Routes>
        <Route path="/admin" element={<RequireAdminRoute />}>
          <Route index element={<div>admin-home</div>} />
        </Route>
        <Route path="/delivery" element={<div>delivery-home</div>} />
      </Routes>,
      ['/admin'],
    )

    await waitFor(() => expect(screen.getByText('This area is for administrators')).toBeTruthy())
    expect(screen.queryByText('admin-home')).toBeNull()
  })

  it('allows DELIVERY_STAFF through the delivery route after session restoration', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'DELIVERY_STAFF' })

    renderWithRouter(
      <Routes>
        <Route path="/delivery" element={<RequireDeliveryStaffRoute />}>
          <Route index element={<div>delivery-home</div>} />
        </Route>
      </Routes>,
      ['/delivery'],
    )

    await waitFor(() => expect(screen.getByText('delivery-home')).toBeTruthy())
  })

  it('blocks CUSTOMER from the delivery route and returns them to their dashboard', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'CUSTOMER' })

    renderWithRouter(
      <Routes>
        <Route path="/delivery" element={<RequireDeliveryStaffRoute />}>
          <Route index element={<div>delivery-home</div>} />
        </Route>
        <Route path="/account" element={<div>customer-home</div>} />
      </Routes>,
      ['/delivery'],
    )

    await waitFor(() => expect(screen.getByText('customer-home')).toBeTruthy())
    expect(screen.queryByText('delivery-home')).toBeNull()
  })
})

describe('navigation and logout', () => {
  it('shows the admin studio link only for an ADMIN', async () => {
    seedSession('stored-token')
    installFetch({ meRole: 'ADMIN' })

    const { unmount } = renderWithRouter(
      <AccountMenu onSignOut={() => {}} bagCount={0} wishlistCount={0} />,
    )

    fireEvent.click(await screen.findByRole('button', { name: /Land Phalll menu/i }))
    expect(screen.getByRole('link', { name: /Admin studio/i })).toBeTruthy()

    unmount()
    vi.unstubAllGlobals()
    clearAccessToken()
    window.localStorage.clear()

    installFetch({ meRole: 'CUSTOMER' })
    seedSession('stored-token')

    renderWithRouter(<AccountMenu onSignOut={() => {}} bagCount={0} wishlistCount={0} />)

    fireEvent.click(await screen.findByRole('button', { name: /Land Phalll menu/i }))
    expect(screen.queryByRole('link', { name: /Admin studio/i })).toBeNull()
  })

  it('calls the backend and clears the token and the user on logout without touching localStorage', async () => {
    seedSession('stored-token')
    const posts = vi.spyOn(BroadcastChannel.prototype, 'postMessage')
    const fetchMock = installFetch({ meRole: 'ADMIN' })

    renderWithRouter(<AuthProbe />)

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('ADMIN'))
    expect(readAccessToken()).toBe('stored-token')
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('NONE'))
    expect(readAccessToken()).toBeNull()
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull()
    expect(fetchMock.mock.calls.some(([input]) => String(input).endsWith('/auth/logout'))).toBe(true)

    const logoutBroadcast = posts.mock.calls
      .map((call) => call[0] as Record<string, unknown>)
      .find((msg) => msg.status === 'logout')
    expect(logoutBroadcast).toBeDefined()
    expect(JSON.stringify(logoutBroadcast)).not.toContain('stored-token')
  })

  it('stores login access token in memory only and never writes it to localStorage', async () => {
    const posts = vi.spyOn(BroadcastChannel.prototype, 'postMessage')
    installFetch({ loginRole: 'CUSTOMER', meRole: 'CUSTOMER' })
    renderLogin()

    submitCredentials()

    await waitFor(() => expect(screen.getByText('customer-landing')).toBeTruthy())
    expect(readAccessToken()).toBe('new-access-token')
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull()
    expect(window.localStorage.length).toBe(0)
    expect(JSON.stringify(posts.mock.calls)).not.toContain('new-access-token')
  })

  it('does not call /auth/refresh or /auth/me during guest navigation', async () => {
    const fetchMock = installFetch({ meRole: 'CUSTOMER' })

    renderWithRouter(<AuthProbe />)

    await waitFor(() => expect(screen.getByTestId('initializing').textContent).toBe('false'))
    expect(screen.getByTestId('role').textContent).toBe('NONE')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('restores session on page reload via refresh cookie without writing localStorage', async () => {
    document.cookie = 'lomor_csrf=csrf-reload-token'
    installFetch({
      refresh: async () => jsonResponse({ accessToken: 'refreshed-access-token', expiresIn: '15m' }),
      meRole: 'CUSTOMER',
    })

    renderWithRouter(<AuthProbe />)

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('CUSTOMER'))
    expect(readAccessToken()).toBe('refreshed-access-token')
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull()
    expect(window.localStorage.length).toBe(0)
  })

  it('refreshes an expired access token during bootstrap', async () => {
    document.cookie = 'lomor_csrf=csrf-expired-token'
    const realNow = Date.now()
    vi.spyOn(Date, 'now').mockReturnValueOnce(realNow - 120_000)
    writeAccessToken('stale-token', '10s')
    installFetch({
      refresh: async () => jsonResponse({ accessToken: 'renewed-token', expiresIn: '15m' }),
      meRole: 'ADMIN',
    })

    renderWithRouter(<AuthProbe />)

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('ADMIN'))
    expect(readAccessToken()).toBe('renewed-token')
    expect(window.localStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('synchronizes logout across tabs when a credential-free logout broadcast arrives', async () => {
    seedSession('active-tab-token')
    installFetch({ meRole: 'CUSTOMER' })

    renderWithRouter(<AuthProbe />)

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('CUSTOMER'))
    expect(readAccessToken()).toBe('active-tab-token')

    const siblingChannel = new BroadcastChannel('lomor-auth-refresh-status')
    await act(async () => {
      siblingChannel.postMessage({
        operationId: 'auth-logout',
        status: 'logout',
        generation: 1,
        timestamp: Date.now(),
      })
    })
    siblingChannel.close()

    await waitFor(() => expect(screen.getByTestId('role').textContent).toBe('NONE'))
    expect(readAccessToken()).toBeNull()
  })
})
