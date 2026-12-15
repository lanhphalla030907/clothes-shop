import { apiGetOne, apiPatch, apiPost } from '@/lib/api/client'
import { API } from '@/lib/api/config'
import { ApiError, isApiError, toUserMessage } from '@/lib/api/errors'
import type { AuthSession, AuthUser, Credentials, RegisterInput } from './authTypes'
export type { AuthSession, AuthUser, Credentials, RegisterInput }

/**
 * The two calls sign-in is made of.
 *
 * Neither builds a header: `client.ts` attaches the bearer token, so the token
 * obtained by {@link loginUser} is picked up automatically by the
 * {@link fetchCurrentUser} that follows it.
 */

const isAuthSession = (value: AuthSession | undefined): value is AuthSession =>
  typeof value?.accessToken === 'string' && value.accessToken.length > 0

export const loginUser = async (credentials: Credentials): Promise<AuthSession> => {
  // Login sets the HttpOnly refresh cookies; credentials must be included or
  // the browser silently discards them.
  const session = await apiPost<AuthSession>(API.login, credentials, {
    credentials: 'include',
  })

  if (!isAuthSession(session)) {
    throw new ApiError('The studio could not start a session.', { kind: 'unknown' })
  }

  return session
}

export const loginWithGoogle = async (idToken: string, nonce?: string): Promise<AuthSession> => {
  const session = await apiPost<AuthSession>(
    API.googleLogin,
    { idToken, nonce },
    { credentials: 'include' },
  )

  if (!isAuthSession(session)) {
    throw new ApiError('The studio could not start a session.', { kind: 'unknown' })
  }

  return session
}

/** Revokes the cookie's refresh family before local state is forgotten. */
export const logoutSession = async (): Promise<void> => {
  await apiPost<void>(API.logout, undefined, {
    credentials: 'include',
    csrf: true,
  })
}

export interface UserIdentity {
  id: string
  provider: string
  createdAt: string
}

export const linkGoogleIdentity = async (
  idToken: string,
  nonce?: string,
): Promise<{ success: boolean; provider: string }> => {
  const result = await apiPost<{ success: boolean; provider: string }>(API.linkGoogle, { idToken, nonce })
  if (result === undefined) {
    throw new ApiError('Google account linking could not be completed.', { kind: 'unknown' })
  }
  return result
}

export const fetchLinkedIdentities = async (): Promise<UserIdentity[]> => {
  const identities = await apiGetOne<UserIdentity[]>(API.identities)
  return Array.isArray(identities) ? identities : []
}

export const registerUser = async (input: RegisterInput): Promise<AuthUser> => {
  const user = await apiPost<AuthUser>(API.register, input)
  if (user === undefined) {
    throw new ApiError('Registration could not be completed.', { kind: 'unknown' })
  }
  return user
}

/** The message the API answers email-verification and password-reset calls with. */
interface AuthActionMessage {
  message?: string
}

export const verifyEmail = async (token: string): Promise<string> => {
  const result = await apiPost<AuthActionMessage>(API.verifyEmail, { token })

  if (result === undefined || typeof result.message !== 'string' || result.message.length === 0) {
    throw new ApiError('Your email could not be verified.', { kind: 'unknown' })
  }

  return result.message
}

export const resendVerificationEmail = async (email: string): Promise<string> => {
  const result = await apiPost<AuthActionMessage>(API.resendVerification, { email })

  if (result === undefined || typeof result.message !== 'string' || result.message.length === 0) {
    throw new ApiError('The verification email request could not be completed.', {
      kind: 'unknown',
    })
  }

  return result.message
}

/**
 * Asks for a reset link.
 *
 * The server answers identically whether or not the address belongs to an
 * account, so this function returns nothing about existence. `undefined` means
 * the server broke its contract, not that the address was unknown.
 */
export const requestPasswordReset = async (email: string): Promise<string> => {
  const result = await apiPost<AuthActionMessage>(API.forgotPassword, { email })

  if (result === undefined || typeof result.message !== 'string' || result.message.length === 0) {
    throw new ApiError('The reset request could not be completed.', { kind: 'unknown' })
  }

  return result.message
}

/** Completes a reset with the token from the emailed link. */
export const submitPasswordReset = async (input: {
  token: string
  newPassword: string
  confirmPassword: string
}): Promise<string> => {
  const result = await apiPost<AuthActionMessage>(API.resetPassword, input)

  if (result === undefined || typeof result.message !== 'string' || result.message.length === 0) {
    throw new ApiError('The password could not be reset.', { kind: 'unknown' })
  }

  return result.message
}

/**
 * The caller's own record.
 *
 * A contract check rather than trust: this response decides whether the app
 * treats the token as a session, so a body that is not a user must fail loudly
 * instead of rendering an account with every field blank.
 */
export const fetchCurrentUser = async (signal?: AbortSignal): Promise<AuthUser> => {
  const user = await apiGetOne<AuthUser>(API.me, { signal })

  if (typeof user?.id !== 'string' || user.id.length === 0) {
    throw new ApiError('Your account could not be loaded.', { kind: 'unknown' })
  }

  return user
}

export type UpdateProfileInput = {
  firstName?: string
  lastName?: string
  phone?: string | null
}

export const updateMyProfile = async (input: UpdateProfileInput): Promise<AuthUser> => {
  const user = await apiPatch<AuthUser>(API.me, input)
  if (typeof user?.id !== 'string' || user.id.length === 0) {
    throw new ApiError('Your profile could not be updated.', { kind: 'unknown' })
  }
  return user
}

export type ChangePasswordInput = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export const changeMyPassword = async (input: ChangePasswordInput): Promise<string> => {
  const result = await apiPost<{ message?: string }>(API.changePassword, input)
  if (result === undefined || typeof result.message !== 'string' || result.message.length === 0) {
    throw new ApiError('Your password could not be changed.', { kind: 'unknown' })
  }
  return result.message
}

export const profileUpdateErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'validation') {
      return error.details[0] ?? 'Check the details you entered and try again.'
    }
    if (error.kind === 'unauthorized') {
      return 'Please sign in again to update your profile.'
    }
  }

  return toUserMessage(error)
}

export const changePasswordErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'validation') {
      return error.details[0] ?? 'Check your password details and try again.'
    }
    if (error.kind === 'unauthorized') {
      return 'Please sign in again to change your password.'
    }
  }

  return toUserMessage(error)
}

/**
 * A sentence for a sign-in that was refused.
 *
 * The server answers `401` identically for an unknown email, a wrong password
 * and a suspended account — by design, so the form cannot be used to test which
 * addresses exist. Every branch below preserves that: nothing here names a
 * field the server did not name, and no status code or stack reaches the page.
 */
export const loginErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'unauthorized') return error.details[0] ?? 'Email or password is incorrect.'
    if (error.kind === 'conflict')
      return error.details[0] ?? 'Sign-in failed due to an account conflict.'
    if (error.kind === 'rateLimited')
      return 'Too many attempts just now. Give it a moment, then try again.'
    if (error.kind === 'validation')
      return error.details[0] ?? 'Check your email address and password and try again.'
  }

  return toUserMessage(error)
}

export const registerErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'conflict') {
      return error.details[0] ?? 'An account with this email already exists.'
    }
    if (error.kind === 'unavailable') {
      return (
        error.details[0] ??
        'Email verification is temporarily unavailable. Please try again later.'
      )
    }
    if (error.kind === 'rateLimited')
      return 'Too many attempts just now. Give it a moment, then try again.'
    if (error.kind === 'validation')
      return error.details[0] ?? 'Check the details you entered and try again.'
  }

  return toUserMessage(error)
}

const VERIFICATION_UNAVAILABLE_MESSAGE =
  'Email verification is temporarily unavailable. Please try again later.'

export const verifyEmailErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'validation' || error.kind === 'unauthorized') {
      return (
        error.details[0] ??
        'This email verification link is invalid or has expired. Request a new one.'
      )
    }
    if (error.kind === 'unavailable') {
      return error.details[0] ?? VERIFICATION_UNAVAILABLE_MESSAGE
    }
    if (error.kind === 'rateLimited') {
      return 'Too many attempts just now. Give it a moment, then try again.'
    }
  }

  return toUserMessage(error)
}

export const resendVerificationErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'unavailable') {
      return error.details[0] ?? VERIFICATION_UNAVAILABLE_MESSAGE
    }
    if (error.kind === 'rateLimited') {
      return 'Too many verification requests just now. Give it a minute, then try again.'
    }
    if (error.kind === 'validation') {
      return error.details[0] ?? 'Check your email address and try again.'
    }
  }

  return toUserMessage(error)
}

const PASSWORD_RESET_UNAVAILABLE_MESSAGE =
  'Password reset is temporarily unavailable. Please try again later.'

/** A sentence for a reset request that was refused. */
export const passwordResetRequestErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'unavailable')
      return error.details[0] ?? PASSWORD_RESET_UNAVAILABLE_MESSAGE
    if (error.kind === 'rateLimited')
      return 'Too many reset requests just now. Give it a minute, then try again.'
    if (error.kind === 'validation')
      return error.details[0] ?? 'Check your email address and try again.'
  }

  return toUserMessage(error)
}

/**
 * A sentence for a reset that was refused.
 *
 * The server deliberately uses one message for invalid, expired, already-used
 * and concurrently-consumed tokens, so every `400` reads the same here too.
 */
export const passwordResetErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    if (error.kind === 'validation' || error.kind === 'unauthorized')
      return error.details[0] ?? 'This password reset link is invalid or has expired.'
    if (error.kind === 'unavailable')
      return error.details[0] ?? PASSWORD_RESET_UNAVAILABLE_MESSAGE
    if (error.kind === 'rateLimited')
      return 'Too many attempts just now. Give it a moment, then try again.'
  }

  return toUserMessage(error)
}
