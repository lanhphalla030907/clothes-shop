import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Login from './Login'

const { loginMock, resendVerificationEmailMock, authState } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  resendVerificationEmailMock: vi.fn(),
  authState: {
    isLoginPending: false,
    loginError: null as string | null,
    loginErrorCode: null as string | null,
    isAuthenticated: false,
    isInitializing: false,
    user: null,
  },
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    ...authState,
    login: loginMock,
  }),
}))

vi.mock('@/features/auth/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/auth/api')>()
  return {
    ...actual,
    resendVerificationEmail: resendVerificationEmailMock,
  }
})

vi.mock('@/components/auth/GoogleAuthButton', () => ({
  GoogleAuthButton: () => <div data-testid="google-auth-button" />,
}))

beforeEach(() => {
  loginMock.mockReset()
  resendVerificationEmailMock.mockReset()
  authState.loginError = null
  authState.loginErrorCode = null
})

afterEach(cleanup)

describe('Login unverified email flow', () => {
  it('offers resend verification action when login is blocked with EMAIL_NOT_VERIFIED', async () => {
    authState.loginError = 'Please verify your email address before signing in.'
    authState.loginErrorCode = 'EMAIL_NOT_VERIFIED'
    resendVerificationEmailMock.mockResolvedValue(
      'If an account for that email still needs verification, a new verification link has been sent.',
    )

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Login />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: 'ada@example.com' },
    })

    expect(screen.getByRole('alert').textContent).toContain(
      'Please verify your email address before signing in.',
    )

    fireEvent.click(screen.getByRole('button', { name: /resend verification email/i }))

    const status = await screen.findByRole('status')
    expect(status.textContent).toContain('new verification link')
    expect(resendVerificationEmailMock).toHaveBeenCalledWith('ada@example.com')
  })

  it('does not show resend verification prompt for ordinary credential errors', () => {
    authState.loginError = 'Invalid email or password'
    authState.loginErrorCode = null

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Login />
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert').textContent).toContain('Invalid email or password')
    expect(screen.queryByRole('button', { name: /resend verification email/i })).toBeNull()
  })
})
