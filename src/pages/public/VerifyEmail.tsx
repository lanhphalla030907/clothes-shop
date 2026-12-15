import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Action } from '@/components/ui/Action'
import { AuthLink, AuthShell } from '@/components/auth/AuthShell'
import { ResendVerificationPanel } from '@/components/auth/ResendVerificationPanel'
import { FormError } from '@/components/account/Field'
import { verifyEmail, verifyEmailErrorMessage } from '@/features/auth/api'

const MISSING_TOKEN_MESSAGE =
  'This email verification link is invalid or has expired. Request a new one.'

function VerifyEmailTokenView({ token }: { token: string }) {
  const requestRef = useRef<{ token: string; promise: Promise<string> } | null>(null)
  const [isPending, setIsPending] = useState(true)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    // Reuse the same in-flight promise across React StrictMode remounts so a
    // single-use verification token is never submitted twice.
    if (requestRef.current === null || requestRef.current.token !== token) {
      requestRef.current = {
        token,
        promise: verifyEmail(token),
      }
    }

    let active = true

    void requestRef.current.promise
      .then((message) => {
        if (!active) return
        setSuccessMessage(message)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(verifyEmailErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsPending(false)
      })

    return () => {
      active = false
    }
  }, [token])

  if (isPending) {
    return (
      <AuthShell
        eyebrow="Email verification"
        title="Verifying your email"
        description="Please wait a moment while we confirm your verification link."
        footer={
          <>
            Already verified? <AuthLink to="/login">Sign in</AuthLink>
          </>
        }
      >
        <div role="status" className="border border-line bg-bone px-5 py-5">
          <p className="text-[14.5px] leading-relaxed text-ink">
            Checking your verification token…
          </p>
        </div>
      </AuthShell>
    )
  }

  if (successMessage !== null) {
    return (
      <AuthShell
        eyebrow="Email verification"
        title="Email verified"
        description="Your email address has been confirmed. You can now sign in to your account."
        footer={
          <>
            Need help? <AuthLink to="/login">Go to sign in</AuthLink>
          </>
        }
      >
        <div className="space-y-5">
          <div role="status" className="border border-line bg-bone px-5 py-5">
            <p className="text-[14.5px] leading-relaxed text-ink">{successMessage}</p>
          </div>
          <Action to="/login" size="lg" className="w-full">
            Sign in
          </Action>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      eyebrow="Email verification"
      title="This link cannot be used"
      description="Verification links work once and expire after 24 hours. Request a fresh link below."
      footer={
        <>
          Already verified? <AuthLink to="/login">Back to sign in</AuthLink>
        </>
      }
    >
      <div className="space-y-5">
        <FormError message={errorMessage ?? MISSING_TOKEN_MESSAGE} />
        <ResendVerificationPanel allowEmailInput buttonLabel="Send new verification link" />
      </div>
    </AuthShell>
  )
}

export default function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const token = (searchParams.get('token') ?? '').trim()

  if (token.length === 0) {
    return (
      <AuthShell
        eyebrow="Email verification"
        title="This link cannot be used"
        description="Verification links work once and expire after 24 hours. Request a fresh link below."
        footer={
          <>
            Already verified? <AuthLink to="/login">Back to sign in</AuthLink>
          </>
        }
      >
        <div className="space-y-5">
          <FormError message={MISSING_TOKEN_MESSAGE} />
          <ResendVerificationPanel allowEmailInput buttonLabel="Send new verification link" />
        </div>
      </AuthShell>
    )
  }

  return <VerifyEmailTokenView key={token} token={token} />
}
