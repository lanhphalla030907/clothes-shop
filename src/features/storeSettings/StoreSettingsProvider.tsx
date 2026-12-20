import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { isAbortError } from '@/lib/api/errors'
import type { PublicStoreSettings } from '@/types/api'
import { fetchPublicStoreSettings } from './api'
import { DEFAULT_PUBLIC_STORE_SETTINGS, normalizePublicStoreSettings } from './defaults'
import { StoreSettingsContext, type StoreSettingsContextValue } from './storeSettingsContext'

/**
 * Fetches `GET /store-settings/public` once at the application root and shares
 * the resolved storefront identity across Navbar, Footer, Hero, and About.
 *
 * Falls back cleanly to LOMOR defaults whenever the request fails or returns
 * incomplete values so storefront rendering is never blocked or broken.
 */
export function StoreSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PublicStoreSettings>(DEFAULT_PUBLIC_STORE_SETTINGS)
  const [isLoading, setIsLoading] = useState(true)
  const [isFallback, setIsFallback] = useState(true)
  const [error, setError] = useState<unknown>(null)

  const mountedRef = useRef(true)
  const requestIdRef = useRef(0)
  const inFlightRef = useRef<Promise<PublicStoreSettings> | null>(null)
  const settingsRef = useRef(settings)

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  const load = useCallback(async (signal?: AbortSignal): Promise<PublicStoreSettings> => {
    if (inFlightRef.current) {
      return inFlightRef.current
    }

    const id = requestIdRef.current + 1
    requestIdRef.current = id
    setIsLoading(true)

    const promise = fetchPublicStoreSettings(signal)
      .then((result) => {
        const normalized = normalizePublicStoreSettings(result)
        if (mountedRef.current && requestIdRef.current === id) {
          setSettings(normalized)
          setIsFallback(false)
          setError(null)
        }
        return normalized
      })
      .catch((cause: unknown) => {
        if (isAbortError(cause)) {
          return settingsRef.current
        }
        if (mountedRef.current && requestIdRef.current === id) {
          setSettings((current) => current ?? DEFAULT_PUBLIC_STORE_SETTINGS)
          setIsFallback(true)
          setError(cause)
        }
        return settingsRef.current
      })
      .finally(() => {
        if (inFlightRef.current === promise) {
          inFlightRef.current = null
        }
        if (mountedRef.current && requestIdRef.current === id) {
          setIsLoading(false)
        }
      })

    inFlightRef.current = promise
    return promise
  }, [])

  useEffect(() => {
    mountedRef.current = true
    const controller = new AbortController()
    void load(controller.signal)

    return () => {
      mountedRef.current = false
      controller.abort()
      inFlightRef.current = null
    }
  }, [load])

  const refresh = useCallback(() => load(), [load])

  const applySettings = useCallback((next: PublicStoreSettings) => {
    setSettings(normalizePublicStoreSettings(next))
    setIsFallback(false)
    setError(null)
  }, [])

  const value = useMemo<StoreSettingsContextValue>(
    () => ({
      settings,
      isLoading,
      isFallback,
      error,
      refresh,
      applySettings,
    }),
    [settings, isLoading, isFallback, error, refresh, applySettings],
  )

  return (
    <StoreSettingsContext.Provider value={value}>
      {children}
    </StoreSettingsContext.Provider>
  )
}
