/**
 * The only file in the frontend that touches the access token.
 *
 * The access token, its expiry timestamp, and its monotonic generation are held
 * strictly in memory and are never written to Web Storage or IndexedDB.
 * The HttpOnly refresh cookie is never readable here; an expired in-memory
 * token is kept until a refresh has been attempted so a stale local clock does
 * not end a live server session.
 */

const LEGACY_STORAGE_KEY = 'ctrl.session.v1'
const CSRF_COOKIE = 'lomor_csrf'

interface InMemorySession {
  accessToken: string
  expiresAt: string | null
  /** Incremented whenever this store receives a new access token or clears an active one. */
  generation: number
}

/** Read from one storage snapshot so token and generation cannot be torn. */
export interface SessionSnapshot {
  accessToken: string | null
  generation: number
}

export interface UnauthorizedEvent {
  hadToken: boolean
}

type UnauthorizedListener = (event: UnauthorizedEvent) => void

const unauthorizedListeners = new Set<UnauthorizedListener>()
const DURATION = /^(\d{1,9})(s|m|h|d)$/
const UNIT_MS: Record<string, number> = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }

let currentSession: InMemorySession | null = null
let currentGeneration = 0

const purgeLegacyPersistedSession = (): void => {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
    }
  } catch {
    /* storage unavailable */
  }
}

purgeLegacyPersistedSession()

const normalizeExpiresIn = (expiresIn: string | number): string =>
  typeof expiresIn === 'string' ? expiresIn : `${expiresIn}s`

const expiryFrom = (expiresIn: string | number): string | null => {
  const match = DURATION.exec(normalizeExpiresIn(expiresIn).trim())
  if (!match) return null
  const amount = Number(match[1])
  const unit = match[2]
  if (!Number.isFinite(amount) || unit === undefined) return null
  return new Date(Date.now() + amount * (UNIT_MS[unit] ?? 0)).toISOString()
}

/** Current in-memory token and its generation from a single atomic read. */
export const readSessionSnapshot = (): SessionSnapshot => ({
  accessToken: currentSession?.accessToken ?? null,
  generation: currentGeneration,
})

/** Monotonic marker for the current session state; used to reject stale 401s. */
export const readTokenGeneration = (): number => currentGeneration

/** In-memory token, even if locally expired; never cleared as a read side effect. */
export const readAccessToken = (): string | null => currentSession?.accessToken ?? null

/** Whether the in-memory token exists and has not obviously expired locally. */
export const hasUsableAccessToken = (): boolean => {
  if (currentSession === null) return false
  return currentSession.expiresAt === null || Date.parse(currentSession.expiresAt) > Date.now()
}

export const writeAccessToken = (accessToken: string, expiresIn: string | number): void => {
  if (accessToken.length === 0) return
  currentGeneration += 1
  currentSession = {
    accessToken,
    expiresAt: expiryFrom(expiresIn),
    generation: currentGeneration,
  }
  purgeLegacyPersistedSession()
}

export const clearAccessToken = (): void => {
  if (currentSession !== null) {
    currentGeneration += 1
    currentSession = null
  }
  purgeLegacyPersistedSession()
}

/** Reads the double-submit CSRF cookie only at the moment it is needed. */
export const readCsrfCookie = (): string | null => {
  if (typeof document === 'undefined') return null
  for (const part of document.cookie.split(';')) {
    const index = part.indexOf('=')
    if (index <= 0 || part.slice(0, index).trim() !== CSRF_COOKIE) continue
    try {
      return decodeURIComponent(part.slice(index + 1).trim())
    } catch {
      return null
    }
  }
  return null
}

export const onUnauthorized = (listener: UnauthorizedListener): (() => void) => {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

/** Announces only a confirmed terminal session failure. */
export const emitUnauthorized = (event: UnauthorizedEvent): void => {
  for (const listener of unauthorizedListeners) listener(event)
}
