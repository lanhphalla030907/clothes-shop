import { apiDelete, apiGetOne, apiPatch, apiRequest } from '@/lib/api/client'
import { API, UPLOAD_TIMEOUT_MS } from '@/lib/api/config'
import { ApiError, toUserMessage } from '@/lib/api/errors'
import type {
  AdminStoreSettings,
  PublicStoreSettings,
  UpdateStoreSettingsInput,
} from '@/types/api'

export const fetchAdminStoreSettings = (
  signal?: AbortSignal,
): Promise<AdminStoreSettings> =>
  apiGetOne<AdminStoreSettings>(API.adminStoreSettings, { signal })

export const updateAdminStoreSettings = async (
  body: UpdateStoreSettingsInput,
): Promise<AdminStoreSettings> => {
  const updated = await apiPatch<AdminStoreSettings>(API.adminStoreSettings, body)
  if (!updated) {
    throw new ApiError('The updated store settings were not returned by the server.', {
      kind: 'server',
    })
  }
  return updated
}

export const uploadStoreLogo = async (file: File): Promise<AdminStoreSettings> => {
  const form = new FormData()
  form.append('file', file)

  const updated = await apiRequest<AdminStoreSettings>(`${API.adminStoreSettings}/logo`, {
    method: 'PUT',
    body: form,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  })
  if (!updated) {
    throw new ApiError('The updated store settings were not returned by the server.', {
      kind: 'server',
    })
  }
  return updated
}

export const removeStoreLogo = async (): Promise<AdminStoreSettings> => {
  const updated = await apiDelete<AdminStoreSettings>(`${API.adminStoreSettings}/logo`)
  if (!updated) {
    throw new ApiError('The updated store settings were not returned by the server.', {
      kind: 'server',
    })
  }
  return updated
}

export const fetchPublicStoreSettings = (
  signal?: AbortSignal,
): Promise<PublicStoreSettings> =>
  apiGetOne<PublicStoreSettings>(API.publicStoreSettings, { signal })

export const storeSettingsErrorMessage = (error: unknown): string => toUserMessage(error)
