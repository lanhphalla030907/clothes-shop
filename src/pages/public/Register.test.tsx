import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/api/errors'
import Register from './Register'

const { registerUserMock, resendVerificationEmailMock, showFeedbackMock } = vi.hoisted(() => ({
  registerUserMock: vi.fn(),
  resendVerificationEmailMock: vi.fn(),
  showFeedbackMock: vi.fn(),
}))

vi.mock('@/features/auth/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/auth/api')>()
  return {
    ...actual,
    registerUser: registerUserMock,
    resendVerificationEmail: resendVerificationEmailMock,
  }
})

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: false }),
}))

vi.mock('@/context/feedbackContext', () => ({
  useFeedback: () => ({ showFeedback: showFeedbackMock }),
}))

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Register />
    </MemoryRouter>,
  )

const fillAndSubmit = () => {
  fireEvent.change(screen.getByLabelText(/^First name/i), { target: { value: 'Ada' } })
  fireEvent.change(screen.getByLabelText(/^Last name/i), { target: { value: 'Lovelace' } })
  fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: 'ada@example.com' } })
  fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'Str0ng!Passw0rd' } })
  fireEvent.change(screen.getByLabelText(/^Confirm password/i), {
    target: { value: 'Str0ng!Passw0rd' },
  })
  fireEvent.click(screen.getByRole('button', { name: /create account/i }))
}

beforeEach(() => {
  registerUserMock.mockReset()
  resendVerificationEmailMock.mockReset()
  showFeedbackMock.mockReset()
})

afterEach(cleanup)

describe('Register', () => {
  it('shows the check-your-inbox verification state and resend cooldown after registration', async () => {
    registerUserMock.mockResolvedValue({
      id: 'user-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      phone: null,
      status: 'ACTIVE',
      role: 'CUSTOMER',
      emailVerifiedAt: null,
      lastLoginAt: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })

    renderPage()
    fillAndSubmit()

    const status = await screen.findByRole('status')
    expect(status.textContent).toContain('ada@example.com')
    expect(screen.getByRole('heading', { name: /check your inbox/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /go to sign in/i }).getAttribute('href')).toBe('/login')
    const resendButton = screen.getByRole('button', { name: /resend in 60s/i }) as HTMLButtonElement
    expect(resendButton.disabled).toBe(true)
  })

  it('surfaces 503 unavailability errors without entering the inbox state', async () => {
    registerUserMock.mockRejectedValue(
      new ApiError('Email verification is temporarily unavailable. Please try again later.', {
        kind: 'unavailable',
        status: 503,
      }),
    )

    renderPage()
    fillAndSubmit()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('temporarily unavailable')
    expect(screen.queryByRole('status')).toBeNull()
  })
})
