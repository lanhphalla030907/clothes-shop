import { useEffect, useState, type FormEvent } from 'react'
import { Action } from '@/components/ui/Action'
import { Panel, PanelHeader } from '@/components/account/PageHeader'
import { FormError, TextField } from '@/components/account/Field'
import { profileUpdateErrorMessage, updateMyProfile } from '@/features/auth/api'
import { useAuth } from '@/features/auth/useAuth'

type FormState = {
  firstName: string
  lastName: string
  phone: string
}

type FieldErrors = Partial<Record<keyof FormState, string>>

const toFormState = (user: { firstName: string; lastName: string; phone: string | null } | null): FormState => ({
  firstName: user?.firstName ?? '',
  lastName: user?.lastName ?? '',
  phone: user?.phone ?? '',
})

const validate = (values: FormState): FieldErrors => {
  const errors: FieldErrors = {}
  const firstName = values.firstName.trim()
  const lastName = values.lastName.trim()
  const phone = values.phone.trim()

  if (firstName.length < 2) errors.firstName = 'First name must be at least 2 characters.'
  if (lastName.length < 2) errors.lastName = 'Last name must be at least 2 characters.'
  if (phone.length > 30) errors.phone = 'Phone number is too long.'
  return errors
}

export function ProfileSettingsForm() {
  const { user, refreshUser } = useAuth()
  const [values, setValues] = useState<FormState>(() => toFormState(user))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  useEffect(() => {
    setValues(toFormState(user))
  }, [user?.id, user?.firstName, user?.lastName, user?.phone, user?.updatedAt])

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isPending || !user) return

    const nextErrors = validate(values)
    setErrors(nextErrors)
    setServerError(null)
    setSuccess(null)
    if (Object.keys(nextErrors).length > 0) return

    const payload = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone.trim() === '' ? null : values.phone.trim(),
    }

    const unchanged =
      payload.firstName === user.firstName &&
      payload.lastName === user.lastName &&
      (payload.phone ?? null) === (user.phone ?? null)

    if (unchanged) {
      setSuccess('Your profile is already up to date.')
      return
    }

    setIsPending(true)
    try {
      await updateMyProfile(payload)
      await refreshUser()
      setSuccess('Profile updated successfully.')
    } catch (error) {
      setServerError(profileUpdateErrorMessage(error))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Panel>
      <PanelHeader
        title="Profile settings"
        hint="Update your name and phone number. Your email and role are managed separately."
      />
      <form onSubmit={onSubmit} noValidate className="space-y-5 px-5 py-5 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="First name"
            name="firstName"
            autoComplete="given-name"
            required
            value={values.firstName}
            error={errors.firstName}
            onChange={(e) => {
              setValues((v) => ({ ...v, firstName: e.target.value }))
              setErrors((v) => ({ ...v, firstName: undefined }))
              setSuccess(null)
            }}
          />
          <TextField
            label="Last name"
            name="lastName"
            autoComplete="family-name"
            required
            value={values.lastName}
            error={errors.lastName}
            onChange={(e) => {
              setValues((v) => ({ ...v, lastName: e.target.value }))
              setErrors((v) => ({ ...v, lastName: undefined }))
              setSuccess(null)
            }}
          />
        </div>

        <TextField
          label="Phone number"
          name="phone"
          autoComplete="tel"
          inputMode="tel"
          value={values.phone}
          error={errors.phone}
          hint="Optional. Used for delivery contact when needed."
          onChange={(e) => {
            setValues((v) => ({ ...v, phone: e.target.value }))
            setErrors((v) => ({ ...v, phone: undefined }))
            setSuccess(null)
          }}
        />

        {serverError ? <FormError message={serverError} /> : null}
        {success ? (
          <p role="status" className="border-l-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-ink">
            {success}
          </p>
        ) : null}

        <div className="flex items-center gap-3 pt-1">
          <Action type="submit" size="sm" disabled={isPending || !user}>
            {isPending ? 'Saving...' : 'Save changes'}
          </Action>
        </div>
      </form>
    </Panel>
  )
}
