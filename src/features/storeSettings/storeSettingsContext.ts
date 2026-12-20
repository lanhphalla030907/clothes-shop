import { createContext } from 'react'
import type { PublicStoreSettings } from '@/types/api'
import { DEFAULT_PUBLIC_STORE_SETTINGS } from './defaults'

export interface StoreSettingsContextValue {
  settings: PublicStoreSettings
  isLoading: boolean
  isFallback: boolean
  error: unknown
  refresh: () => Promise<PublicStoreSettings>
  applySettings: (next: PublicStoreSettings) => void
}

export const DEFAULT_STORE_SETTINGS_CONTEXT: StoreSettingsContextValue = {
  settings: DEFAULT_PUBLIC_STORE_SETTINGS,
  isLoading: false,
  isFallback: true,
  error: null,
  refresh: async () => DEFAULT_PUBLIC_STORE_SETTINGS,
  applySettings: () => {},
}

export const StoreSettingsContext = createContext<StoreSettingsContextValue>(
  DEFAULT_STORE_SETTINGS_CONTEXT,
)
