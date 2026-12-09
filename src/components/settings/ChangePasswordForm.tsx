import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { Panel, PanelHeader } from '@/components/account/PageHeader'
import { FormError, TextField } from '@/components/account/Field'
import { changeMyPassword, changePasswordErrorMessage } from '@/features/auth/api'
import { useAuth } from '@/features/auth/useAuth'
import { useFeedback } from '@/context/feedbackContext'

type FormState = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

type FieldErrors = Partial<Record<keyof FormState, string>>
type Visible = { current: boolean; next: boolean; confirm: boolean }

const initial: FormState = { currentPassword: '', newPassword: '', confirmPassword: '' }

const validate = (values: FormState): FieldErrors => {
  const errors: FieldErrors = {}
  if (!values.currentPassword) errors.currentPassword = 'Enter your current password.'
  if (values.newPassword.length < 8) errors.newPassword = 'New password must be at least 8 characters.'
  if (values.newPassword.length > 128) errors.newPassword = 'New password is too long.'
  if (!values.confirmPassword) errors.confirmPassword = 'Confirm your new password.'
  if (values.newPassword && values.confirmPassword && values.newPassword !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }
  if (values.currentPassword && values.newPassword && values.currentPassword === values.newPassword) {
    errors.newPassword = 'New password must be different from your current password.'
  }
  return errors
}

function VisibilityToggle({
  visible,
  onToggle,
  label,
}: {
  visible: boolean
  onToggle: () => void
  label: string
}) {
  const Icon = visible ? EyeOff : Eye
  return (
    <button
      type="button"
      onClick={onToggle}
      className="grid size-9 place-items-center text-graphite transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      aria-label={visible ? `Hide ${label}` : `Show ${label}`}
      aria-pressed={visible}
    >
      <Icon size={16} strokeWidth={1.6} aria-hidden />
    </button>
  )
}

export function ChangePasswordForm() {
  const { clearSession } = useAuth()
  const { showFeedback } = useFeedback()
  const navigate = useNavigate()
  const [values, setValues] = useState<FormState>(initial)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [visible, setVisible] = useState<Visible>({ current: false, next: false, confirm: false })

  const setField = (field: keyof FormState, value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((v) => ({ ...v, [field]: undefined }))
    setServerError(null)
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isPending) return

    const nextErrors = validate(values)
    setErrors(nextErrors)
    setServerError(null)
    if (Object.keys(nextErrors).length > 0) return

    setIsPending(true)
    try {
      const message = await changeMyPassword(values)
      showFeedback({
        type: 'success',
        title: 'Password changed',
        message: `${message} Please sign in again.`,
      })
      // Sessions are revoked server-side and existing access tokens are invalidated.
      // Clear local auth state and go to sign-in without attempting a refresh.
      clearSession()
      navigate('/login', { replace: true })
    } catch (error) {
      setServerError(changePasswordErrorMessage(error))
      setIsPending(false)
    }
  }

  return (
    <Panel>
      <PanelHeader
        title="Change password"
        hint="Use your current password to set a new one. After changing it, you will be signed out and need to sign in again."
      />
      <form onSubmit={onSubmit} noValidate className="space-y-5 px-5 py-5 sm:px-6">
        <TextField
          label="Current password"
          name="currentPassword"
          type={visible.current ? 'text' : 'password'}
          autoComplete="current-password"
          required
          value={values.currentPassword}
          error={errors.currentPassword}
          onChange={(e) => setField('currentPassword', e.target.value)}
          trailing={
            <VisibilityToggle
              visible={visible.current}
              onToggle={() => setVisible((v) => ({ ...v, current: !v.current }))}
              label="current password"
            />
          }
        />

        <TextField
          label="New password"
          name="newPassword"
          type={visible.next ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={values.newPassword}
          error={errors.newPassword}
          hint="At least 8 characters."
          onChange={(e) => setField('newPassword', e.target.value)}
          trailing={
            <VisibilityToggle
              visible={visible.next}
              onToggle={() => setVisible((v) => ({ ...v, next: !v.next }))}
              label="new password"
            />
          }
        />

        <TextField
          label="Confirm new password"
          name="confirmPassword"
          type={visible.confirm ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={values.confirmPassword}
          error={errors.confirmPassword}
          onChange={(e) => setField('confirmPassword', e.target.value)}
          trailing={
            <VisibilityToggle
              visible={visible.confirm}
              onToggle={() => setVisible((v) => ({ ...v, confirm: !v.confirm }))}
              label="confirm password"
            />
          }
        />

        {serverError ? <FormError message={serverError} /> : null}

        <div className="flex items-center gap-3 pt-1">
          <Action type="submit" size="sm" disabled={isPending}>
            {isPending ? 'Updating password...' : 'Update password'}
          </Action>
        </div>
      </form>
    </Panel>
  )
}
