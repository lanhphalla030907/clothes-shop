import { StrictMode } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/api/errors'
import VerifyEmail from './VerifyEmail'

const { verifyEmailMock, resendVerificationEmailMock } = vi.hoisted(() => ({
  verifyEmailMock: vi.fn(),
  resendVerificationEmailMock: vi.fn(),
}))

vi.mock('@/features/auth/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/auth/api')>()
  return {
    ...actual,
    verifyEmail: verifyEmailMock,
    resendVerificationEmail: resendVerificationEmailMock,
  }
})

const TOKEN = 'V'.repeat(43)

const renderPage = (token?: string, strict = false) => {
  const tree = (
    <MemoryRouter
      initialEntries={[token === undefined ? '/verify-email' : `/verify-email?token=${token}`]}
    >
      <Routes>
        <Route path="/verify-email" element={<VerifyEmail />} />
      </Routes>
    </MemoryRouter>
  )
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree)
}

beforeEach(() => {
  verifyEmailMock.mockReset()
  resendVerificationEmailMock.mockReset()
})

afterEach(cleanup)

describe('VerifyEmail', () => {
  it('submits the token once even under StrictMode and shows sign-in link on success', async () => {
    verifyEmailMock.mockResolvedValue(
      'Your email address has been verified. You can now sign in.',
    )

    renderPage(TOKEN, true)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /email verified/i })).toBeTruthy()
    })
    expect(verifyEmailMock).toHaveBeenCalledTimes(1)
    expect(verifyEmailMock).toHaveBeenCalledWith(TOKEN)
    expect(screen.getByRole('link', { name: /^sign in$/i }).getAttribute('href')).toBe('/login')
  })

  it('shows invalid-link state and inline resend form when token is missing', async () => {
    resendVerificationEmailMock.mockResolvedValue(
      'If an account for that email still needs verification, a new verification link has been sent.',
    )

    renderPage()

    expect(screen.getByRole('alert').textContent).toContain('invalid or has expired')
    expect(verifyEmailMock).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: '  ada@example.com  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send new verification link/i }))

    const status = await screen.findByRole('status')
    expect(status.textContent).toContain('new verification link')
    expect(resendVerificationEmailMock).toHaveBeenCalledWith('ada@example.com')
  })

  it('shows invalid-link state when token is expired or replayed', async () => {
    verifyEmailMock.mockRejectedValue(
      new ApiError('This email verification link is invalid or has expired. Request a new one.', {
        kind: 'validation',
        status: 400,
      }),
    )

    renderPage(TOKEN)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('invalid or has expired')
    expect(screen.getByRole('button', { name: /send new verification link/i })).toBeTruthy()
  })
})
