export interface FrontendCspOptions {
  /** True only for `vite` dev server (enables HMR websocket and React Refresh preamble). */
  isDev: boolean
  /** Dev server port for HMR websocket allowance. */
  devPort?: number
  /** Optional cross-origin API base URL (`VITE_API_BASE_URL`). */
  apiBaseUrl?: string
  /** Optional CSP report endpoint URI (`report-uri`). */
  reportUri?: string
}

const toOrigin = (rawUrl: string | undefined): string | null => {
  if (!rawUrl) return null
  const trimmed = rawUrl.trim()
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return null
  }
  try {
    return new URL(trimmed).origin
  } catch {
    return null
  }
}

/**
 * Builds the Stage A `Content-Security-Policy-Report-Only` policy for the
 * LOMOR React/Vite frontend using only verified origins.
 *
 * - `script-src` omits `'unsafe-eval'` everywhere and omits `'unsafe-inline'` in
 *   production/preview builds (dev mode adds `'unsafe-inline'` solely for Vite
 *   React Fast Refresh HMR).
 * - `style-src` keeps `'unsafe-inline'` in Stage A because React `style={{...}}`
 *   attributes, Framer Motion, Recharts, and Google Identity Services button
 *   rendering use inline/runtime styles.
 */
export function buildFrontendCspReportOnly(options: FrontendCspOptions): string {
  const { isDev, devPort = 5173, apiBaseUrl, reportUri } = options

  const scriptSrc = [
    "'self'",
    ...(isDev ? ["'unsafe-inline'"] : []),
    'https://accounts.google.com/gsi/client',
  ]

  const styleSrc = ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com']

  const fontSrc = ["'self'", 'https://fonts.gstatic.com']

  const imgSrc = [
    "'self'",
    'data:',
    'blob:',
    'https://res.cloudinary.com',
    'https://images.pexels.com',
    'https://encrypted-tbn0.gstatic.com',
    'https://cdn.jsdelivr.net',
  ]

  const connectSrc = ["'self'", 'https://accounts.google.com']
  const apiOrigin = toOrigin(apiBaseUrl)
  if (apiOrigin !== null && !connectSrc.includes(apiOrigin)) {
    connectSrc.push(apiOrigin)
  }
  if (isDev) {
    connectSrc.push(`ws://localhost:${devPort}`, `ws://127.0.0.1:${devPort}`)
  }

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    `style-src ${styleSrc.join(' ')}`,
    `font-src ${fontSrc.join(' ')}`,
    `img-src ${imgSrc.join(' ')}`,
    `connect-src ${connectSrc.join(' ')}`,
    'frame-src https://accounts.google.com',
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ]

  const cleanReportUri = reportUri?.trim()
  if (cleanReportUri) {
    directives.push(`report-uri ${cleanReportUri}`)
  }

  return directives.join('; ')
}

export function buildFrontendSecurityHeaders(
  options: FrontendCspOptions,
): Record<string, string> {
  return {
    'Content-Security-Policy-Report-Only': buildFrontendCspReportOnly(options),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    // Google Identity Services uses popups/credential handshakes on the HTML document.
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  }
}
