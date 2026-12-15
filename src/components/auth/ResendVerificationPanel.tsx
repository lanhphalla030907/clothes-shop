import { useEffect, useState, type FormEvent } from 'react'
import { Action } from '@/components/ui/Action'
import { FormError, TextField } from '@/components/account/Field'
import {
  resendVerificationEmail,
  resendVerificationErrorMessage,
} from '@/features/auth/api'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESEND_COOLDOWN_SECONDS = 60

export interface ResendVerificationPanelProps {
  initialEmail?: string
  allowEmailInput?: boolean
  initialCooldownSeconds?: number
  buttonLabel?: string
}

export function ResendVerificationPanel({
  initialEmail = '',
  allowEmailInput = false,
  initialCooldownSeconds = 0,
  buttonLabel = 'Resend verification email',
}: ResendVerificationPanelProps) {
  const [email, setEmail] = useState(initialEmail)
  const [emailError, setEmailError] = useState<string | undefined>(undefined)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [cooldown, setCooldown] = useState(initialCooldownSeconds)

  useEffect(() => {
    if (cooldown <= 0) return undefined

    const timer = window.setTimeout(() => {
      setCooldown((remaining) => remaining - 1)
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [cooldown])

  const send = async (address: string) => {
    if (isPending || cooldown > 0) return

    setServerError(null)
    setStatusMessage(null)
    setIsPending(true)

    try {
      const message = await resendVerificationEmail(address)
      setStatusMessage(message)
      setCooldown(RESEND_COOLDOWN_SECONDS)
    } catch (error) {
      setServerError(resendVerificationErrorMessage(error))
    } finally {
      setIsPending(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isPending || cooldown > 0) return

    const trimmed = email.trim()
    if (trimmed.length === 0) {
      setEmailError('Enter your email address.')
      return
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setEmailError('Enter a valid email address.')
      return
    }

    setEmailError(undefined)
    await send(trimmed)
  }

  const label = isPending
    ? 'Sending…'
    : cooldown > 0
      ? `Resend in ${cooldown}s`
      : buttonLabel

  if (!allowEmailInput) {
    const targetEmail = initialEmail.trim()
    return (
      <div className="space-y-3">
        {statusMessage !== null && (
          <div role="status" className="border border-line bg-bone px-4 py-3 text-[13.5px] leading-relaxed text-ink">
            {statusMessage}
          </div>
        )}
        {serverError !== null && <FormError message={serverError} />}
        <Action
          type="button"
          variant="outline"
          size="md"
          className="w-full"
          disabled={isPending || cooldown > 0 || targetEmail.length === 0}
          onClick={() => void send(targetEmail)}
        >
          {label}
        </Action>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={email}
        error={emailError}
        hint="Enter the email address you registered with to receive a new verification link."
        onChange={(event) => {
          setEmail(event.target.value)
          setEmailError(undefined)
          setServerError(null)
        }}
      />

      {statusMessage !== null && (
        <div role="status" className="border border-line bg-bone px-4 py-3 text-[13.5px] leading-relaxed text-ink">
          {statusMessage}
        </div>
      )}

      {serverError !== null && <FormError message={serverError} />}

      <Action
        type="submit"
        size="lg"
        className="w-full"
        disabled={isPending || cooldown > 0}
      >
        {label}
      </Action>
    </form>
  )
}
