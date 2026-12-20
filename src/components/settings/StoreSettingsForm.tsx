import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { RotateCcw, Store, Trash2, Upload } from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { Panel, PanelHeader } from '@/components/account/PageHeader'
import { FormError, TextAreaField, TextField } from '@/components/account/Field'
import { Skeleton } from '@/components/account/Skeleton'
import { useFeedback } from '@/context/feedbackContext'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { useMutation } from '@/hooks/useMutation'
import {
  fetchAdminStoreSettings,
  removeStoreLogo,
  storeSettingsErrorMessage,
  updateAdminStoreSettings,
  uploadStoreLogo,
} from '@/features/storeSettings/api'
import {
  DEFAULT_STORE_LOGO_URL,
  resolveStoreLogoUrl,
} from '@/features/storeSettings/defaults'
import {
  EMPTY_STORE_SETTINGS_FORM,
  MAX_USD_TO_KHR_RATE,
  MIN_USD_TO_KHR_RATE,
  isStoreSettingsFormDirty,
  toStoreSettingsFormValues,
  toUpdateStoreSettingsPayload,
  validateStoreSettingsForm,
  type StoreSettingsField,
  type StoreSettingsFieldErrors,
  type StoreSettingsFormValues,
} from '@/features/storeSettings/form'
import { useStoreSettings } from '@/features/storeSettings/useStoreSettings'
import type { AdminStoreSettings } from '@/types/api'

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024
const ALLOWED_LOGO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
const ALLOWED_LOGO_LABEL = 'JPEG, PNG, or WebP'

function StoreSettingsLoadingSkeleton() {
  return (
    <div className="space-y-6 px-5 py-5 sm:px-6" role="status" aria-busy="true" aria-label="Loading store settings">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-28 w-full" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </div>
  )
}

export function StoreSettingsForm() {
  const { showFeedback } = useFeedback()
  const { applySettings } = useStoreSettings()

  const resource = useAsyncResource<AdminStoreSettings>(
    (signal) => fetchAdminStoreSettings(signal),
    [],
  )

  const [savedSettings, setSavedSettings] = useState<AdminStoreSettings | null>(null)
  const [draftValues, setDraftValues] = useState<StoreSettingsFormValues | null>(null)
  const [errors, setErrors] = useState<StoreSettingsFieldErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const [logoAction, setLogoAction] = useState<'upload' | 'remove' | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const loadedSettings = savedSettings ?? resource.data ?? null
  const baseline = loadedSettings
    ? toStoreSettingsFormValues(loadedSettings)
    : EMPTY_STORE_SETTINGS_FORM
  const values = draftValues ?? baseline

  const mutation = useMutation(
    (payload: ReturnType<typeof toUpdateStoreSettingsPayload>) =>
      updateAdminStoreSettings(payload),
    {
      onSuccess: (saved) => {
        setSavedSettings(saved)
        setDraftValues(null)
        setErrors({})
        setServerError(null)
        setFailedLogoUrl(null)
        setSuccessMessage('Store settings saved successfully.')
        applySettings(saved)
        showFeedback({
          type: 'success',
          title: 'Store settings updated',
          message: 'Your store profile, contact information, and social links have been saved.',
        })
      },
      onError: (cause) => {
        setSuccessMessage(null)
        setServerError(storeSettingsErrorMessage(cause))
      },
    },
  )

  const isDirty = loadedSettings !== null && isStoreSettingsFormDirty(values, baseline)
  const isBusy = mutation.isPending || logoAction !== null
  const trimmedRate = values.usdToKhrRate.trim()
  const parsedRate = Number(trimmedRate)
  const exchangeRateHint =
    trimmedRate !== '' &&
    /^\d+(\.\d{1,2})?$/.test(trimmedRate) &&
    Number.isFinite(parsedRate) &&
    parsedRate > 0
      ? `1 USD = X KHR. Manual rate used for display conversion only (current: 1 USD = ${trimmedRate} KHR).`
      : '1 USD = X KHR. Manual rate used for display conversion only (e.g. 4100 means 1 USD = 4100 KHR).'

  const configuredLogoUrl = resolveStoreLogoUrl(loadedSettings?.storeLogoUrl)
  const logoSrc =
    failedLogoUrl === configuredLogoUrl ? DEFAULT_STORE_LOGO_URL : configuredLogoUrl
  const hasCustomLogo = Boolean(
    loadedSettings?.storeLogoUrl &&
      loadedSettings.storeLogoUrl.trim() !== '' &&
      loadedSettings.storeLogoUrl.trim() !== DEFAULT_STORE_LOGO_URL,
  )

  const syncSavedSettings = (saved: AdminStoreSettings, message: string, title: string, feedback: string) => {
    setSavedSettings(saved)
    setFailedLogoUrl(null)
    setLogoError(null)
    setServerError(null)
    setSuccessMessage(message)
    applySettings(saved)
    showFeedback({ type: 'success', title, message: feedback })
  }

  const setField = (field: StoreSettingsField, nextValue: string) => {
    setDraftValues((current) => ({ ...(current ?? baseline), [field]: nextValue }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setServerError(null)
    setSuccessMessage(null)
  }

  const handleReset = () => {
    if (!loadedSettings || isBusy) return
    setDraftValues(null)
    setErrors({})
    setServerError(null)
    setSuccessMessage(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending || !loadedSettings) return

    const nextErrors = validateStoreSettingsForm(values)
    setErrors(nextErrors)
    setServerError(null)
    setSuccessMessage(null)
    if (Object.keys(nextErrors).length > 0) return

    await mutation.run(toUpdateStoreSettingsPayload(values))
  }

  const handleLogoFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !loadedSettings || isBusy) return

    setLogoError(null)
    setSuccessMessage(null)

    if (!(ALLOWED_LOGO_MIME_TYPES as readonly string[]).includes(file.type)) {
      setLogoError(`Unsupported image type. Please choose a ${ALLOWED_LOGO_LABEL} file.`)
      return
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setLogoError('Logo file is too large. Maximum size is 2 MB.')
      return
    }

    setLogoAction('upload')
    try {
      const saved = await uploadStoreLogo(file)
      syncSavedSettings(
        saved,
        'Store logo uploaded successfully.',
        'Store logo updated',
        'Your new store logo is now visible across the storefront.',
      )
    } catch (cause) {
      setLogoError(storeSettingsErrorMessage(cause))
    } finally {
      setLogoAction(null)
    }
  }

  const handleRemoveLogo = async () => {
    if (!loadedSettings || isBusy || !hasCustomLogo) return
    const confirmed = window.confirm('Remove the custom store logo and restore the default LOMOR logo?')
    if (!confirmed) return

    setLogoError(null)
    setSuccessMessage(null)
    setLogoAction('remove')
    try {
      const saved = await removeStoreLogo()
      syncSavedSettings(
        saved,
        'Store logo removed. The default logo is now active.',
        'Store logo removed',
        'The default LOMOR logo is now shown on the storefront.',
      )
    } catch (cause) {
      setLogoError(storeSettingsErrorMessage(cause))
    } finally {
      setLogoAction(null)
    }
  }

  return (
    <Panel>
      <PanelHeader
        title="Store configuration"
        hint="Manage your public store identity, contact details, address, and social links."
        action={
          isDirty ? (
            <span className="inline-flex items-center rounded-full border border-warning/30 bg-warning-soft px-2.5 py-1 text-[11px] font-semibold text-warning">
              Unsaved changes
            </span>
          ) : loadedSettings ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bone px-2.5 py-1 text-[11px] font-semibold text-graphite">
              <Store size={12} strokeWidth={1.8} aria-hidden />
              Live settings
            </span>
          ) : null
        }
      />

      {resource.isLoading && !loadedSettings ? (
        <StoreSettingsLoadingSkeleton />
      ) : resource.error && !loadedSettings ? (
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <FormError message={storeSettingsErrorMessage(resource.error)} />
          <div>
            <Action type="button" variant="outline" size="sm" onClick={resource.refetch}>
              Retry
            </Action>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-8 px-5 py-5 sm:px-6">
          {resource.error ? (
            <FormError message={storeSettingsErrorMessage(resource.error)} />
          ) : null}

          {/* Store Identity & Read-only Fields */}
          <fieldset className="space-y-5">
            <legend className="text-[12px] font-semibold uppercase tracking-[0.08em] text-graphite">
              Store identity
            </legend>

            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Store name"
                name="storeName"
                required
                maxLength={120}
                placeholder="LOMOR"
                value={values.storeName}
                error={errors.storeName}
                onChange={(e) => setField('storeName', e.target.value)}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="field-base-currency"
                  className="block text-[13px] font-medium text-ink"
                >
                  Base currency
                </label>
                <input
                  id="field-base-currency"
                  name="baseCurrency"
                  type="text"
                  readOnly
                  aria-readonly="true"
                  value="USD"
                  className="h-11 w-full cursor-not-allowed border border-line bg-bone px-3.5 font-mono text-[14px] font-semibold text-graphite focus:outline-none"
                />
                <p className="text-[13px] leading-relaxed text-graphite">
                  Fixed. Product prices and stored money amounts are based on USD.
                </p>
              </div>
            </div>

            <TextAreaField
              label="Description"
              name="description"
              maxLength={1000}
              placeholder="Tell customers about your studio, craft, and aesthetic."
              value={values.description}
              error={errors.description}
              hint="Shown on your public storefront footer and brand pages (up to 1,000 characters)."
              onChange={(e) => setField('description', e.target.value)}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="field-currency" className="block text-[13px] font-medium text-ink">
                  Store display currency
                </label>
                <select
                  id="field-currency"
                  name="currency"
                  value={values.currency}
                  onChange={(e) => setField('currency', e.target.value)}
                  className="h-11 w-full border border-line bg-paper-pure px-3.5 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                >
                  <option value="USD">USD (US Dollar)</option>
                  <option value="KHR">KHR (Cambodian Riel)</option>
                </select>
                {errors.currency ? <p className="text-[13px] leading-relaxed text-danger">{errors.currency}</p> : null}
                <p className="text-[13px] leading-relaxed text-graphite">
                  Controls storefront display currency. Stored base prices remain USD.
                </p>
              </div>

              <TextField
                label="Exchange rate (1 USD = X KHR)"
                name="usdToKhrRate"
                type="number"
                inputMode="decimal"
                step="0.01"
                min={MIN_USD_TO_KHR_RATE}
                max={MAX_USD_TO_KHR_RATE}
                required
                placeholder="4100"
                value={values.usdToKhrRate}
                error={errors.usdToKhrRate}
                hint={exchangeRateHint}
                onChange={(e) => setField('usdToKhrRate', e.target.value)}
              />
            </div>

            <div className="rounded-lg border border-line-soft bg-bone/40 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-paper-pure p-1.5">
                  <img
                    src={logoSrc}
                    alt={`${values.storeName.trim() || 'Store'} logo preview`}
                    onError={() => setFailedLogoUrl(configuredLogoUrl)}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-ink">Storefront logo</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-graphite">
                    {hasCustomLogo
                      ? 'Custom logo is active. Upload a replacement or remove it to restore the default LOMOR logo.'
                      : 'Default logo is active. Upload a custom logo (JPEG, PNG, or WebP, max 2 MB).'}
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="sr-only"
                    aria-label="Upload store logo"
                    onChange={handleLogoFileChange}
                    disabled={isBusy || !loadedSettings}
                  />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Action type="button" variant="outline" size="sm" disabled={isBusy || !loadedSettings} onClick={() => fileInputRef.current?.click()}>
                      <Upload size={14} strokeWidth={1.8} aria-hidden />
                      {logoAction === 'upload' ? 'Uploading...' : hasCustomLogo ? 'Replace logo' : 'Upload logo'}
                    </Action>
                    {hasCustomLogo ? (
                      <Action type="button" variant="ghost" size="sm" disabled={isBusy || !loadedSettings} onClick={() => void handleRemoveLogo()}>
                        <Trash2 size={14} strokeWidth={1.8} aria-hidden />
                        {logoAction === 'remove' ? 'Removing...' : 'Remove logo'}
                      </Action>
                    ) : null}
                  </div>
                  {logoError ? <p className="mt-2 text-[12px] leading-relaxed text-danger">{logoError}</p> : null}
                  {logoAction ? (
                    <p className="mt-2 text-[12px] leading-relaxed text-graphite" role="status">
                      {logoAction === 'upload' ? 'Uploading logo to Cloudinary...' : 'Removing logo...'}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </fieldset>

          {/* Public Contact Details */}
          <fieldset className="space-y-5 border-t border-line-soft pt-6">
            <legend className="text-[12px] font-semibold uppercase tracking-[0.08em] text-graphite">
              Contact information
            </legend>

            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Contact email"
                name="contactEmail"
                type="email"
                autoComplete="email"
                maxLength={255}
                placeholder="hello@lomor.studio"
                value={values.contactEmail}
                error={errors.contactEmail}
                onChange={(e) => setField('contactEmail', e.target.value)}
              />

              <TextField
                label="Phone number"
                name="phoneNumber"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={30}
                placeholder="+855 12 345 678"
                value={values.phoneNumber}
                error={errors.phoneNumber}
                hint="7–30 characters, including at least 7 digits."
                onChange={(e) => setField('phoneNumber', e.target.value)}
              />
            </div>
          </fieldset>

          {/* Store Address */}
          <fieldset className="space-y-5 border-t border-line-soft pt-6">
            <legend className="text-[12px] font-semibold uppercase tracking-[0.08em] text-graphite">
              Store address
            </legend>

            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Address line 1"
                name="addressLine1"
                maxLength={255}
                placeholder="123 Street 240"
                value={values.addressLine1}
                error={errors.addressLine1}
                onChange={(e) => setField('addressLine1', e.target.value)}
              />

              <TextField
                label="Address line 2"
                name="addressLine2"
                maxLength={255}
                placeholder="Suite 2B"
                value={values.addressLine2}
                error={errors.addressLine2}
                onChange={(e) => setField('addressLine2', e.target.value)}
              />

              <TextField
                label="City"
                name="city"
                maxLength={120}
                placeholder="Phnom Penh"
                value={values.city}
                error={errors.city}
                onChange={(e) => setField('city', e.target.value)}
              />

              <TextField
                label="State / Province"
                name="stateProvince"
                maxLength={120}
                placeholder="Phnom Penh"
                value={values.stateProvince}
                error={errors.stateProvince}
                onChange={(e) => setField('stateProvince', e.target.value)}
              />

              <TextField
                label="Postal code"
                name="postalCode"
                maxLength={20}
                placeholder="120207"
                value={values.postalCode}
                error={errors.postalCode}
                onChange={(e) => setField('postalCode', e.target.value)}
              />

              <TextField
                label="Country code"
                name="countryCode"
                maxLength={2}
                placeholder="KH"
                value={values.countryCode}
                error={errors.countryCode}
                hint="2-letter ISO code (e.g. KH, US)."
                onChange={(e) => setField('countryCode', e.target.value.toUpperCase())}
              />
            </div>
          </fieldset>

          {/* Social Links */}
          <fieldset className="space-y-5 border-t border-line-soft pt-6">
            <legend className="text-[12px] font-semibold uppercase tracking-[0.08em] text-graphite">
              Social links
            </legend>

            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Website"
                name="website"
                type="url"
                maxLength={2048}
                placeholder="https://lomor.studio"
                value={values.website}
                error={errors.website}
                onChange={(e) => setField('website', e.target.value)}
              />

              <TextField
                label="Instagram"
                name="instagram"
                type="url"
                maxLength={2048}
                placeholder="https://instagram.com/lomor"
                value={values.instagram}
                error={errors.instagram}
                onChange={(e) => setField('instagram', e.target.value)}
              />

              <TextField
                label="Facebook"
                name="facebook"
                type="url"
                maxLength={2048}
                placeholder="https://facebook.com/lomor"
                value={values.facebook}
                error={errors.facebook}
                onChange={(e) => setField('facebook', e.target.value)}
              />

              <TextField
                label="TikTok"
                name="tiktok"
                type="url"
                maxLength={2048}
                placeholder="https://tiktok.com/@lomor"
                value={values.tiktok}
                error={errors.tiktok}
                onChange={(e) => setField('tiktok', e.target.value)}
              />

              <TextField
                label="X (Twitter)"
                name="x"
                type="url"
                maxLength={2048}
                placeholder="https://x.com/lomor"
                value={values.x}
                error={errors.x}
                onChange={(e) => setField('x', e.target.value)}
              />

              <TextField
                label="YouTube"
                name="youtube"
                type="url"
                maxLength={2048}
                placeholder="https://youtube.com/@lomor"
                value={values.youtube}
                error={errors.youtube}
                onChange={(e) => setField('youtube', e.target.value)}
              />
            </div>
          </fieldset>

          {serverError ? <FormError message={serverError} /> : null}
          {successMessage ? (
            <p
              role="status"
              className="border-l-2 border-success bg-success-soft px-4 py-3 text-sm leading-relaxed text-ink"
            >
              {successMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-5">
            <Action
              type="submit"
              size="sm"
              disabled={mutation.isPending || !loadedSettings}
            >
              {mutation.isPending ? 'Saving...' : 'Save store settings'}
            </Action>
            <Action
              type="button"
              variant="outline"
              size="sm"
              disabled={!isDirty || isBusy}
              onClick={handleReset}
            >
              <RotateCcw size={14} strokeWidth={1.8} aria-hidden />
              Discard changes
            </Action>
          </div>
        </form>
      )}
    </Panel>
  )
}
