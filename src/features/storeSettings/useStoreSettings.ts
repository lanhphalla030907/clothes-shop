import { useContext } from 'react'
import { StoreSettingsContext, type StoreSettingsContextValue } from './storeSettingsContext'

export const useStoreSettings = (): StoreSettingsContextValue =>
  useContext(StoreSettingsContext)
