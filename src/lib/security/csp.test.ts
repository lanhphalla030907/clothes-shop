import { describe, expect, it } from 'vitest'
import {
  buildFrontendCspReportOnly,
  buildFrontendSecurityHeaders,
} from './csp'

describe('Frontend CSP Report-Only policy', () => {
  it('excludes unsafe-inline script-src and ws HMR sources in production/preview mode', () => {
    const policy = buildFrontendCspReportOnly({
      isDev: false,
      apiBaseUrl: 'https://api.example.com/v1',
      reportUri: '/api/security/csp-report',
    })

    expect(policy).not.toContain("'unsafe-eval'")
    expect(policy).not.toContain('ws://')
    expect(policy).not.toContain('*')
    expect(policy).toContain(
      "script-src 'self' https://accounts.google.com/gsi/client",
    )
    expect(policy).toContain(
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
    )
    expect(policy).toContain("font-src 'self' https://fonts.gstatic.com")
    expect(policy).toContain(
      "img-src 'self' data: blob: https://res.cloudinary.com https://images.pexels.com https://encrypted-tbn0.gstatic.com https://cdn.jsdelivr.net",
    )
    expect(policy).toContain(
      "connect-src 'self' https://accounts.google.com https://api.example.com",
    )
    expect(policy).toContain('frame-src https://accounts.google.com')
    expect(policy).toContain("worker-src 'self'")
    expect(policy).toContain("object-src 'none'")
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).toContain('report-uri /api/security/csp-report')
  })

  it('adds Vite HMR script-src and ws connect-src only in dev mode', () => {
    const policy = buildFrontendCspReportOnly({
      isDev: true,
      devPort: 5173,
      reportUri: '/api/security/csp-report',
    })

    expect(policy).not.toContain("'unsafe-eval'")
    expect(policy).toContain(
      "script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client",
    )
    expect(policy).toContain('ws://localhost:5173 ws://127.0.0.1:5173')
  })

  it('emits Content-Security-Policy-Report-Only and baseline headers without enforcing CSP', () => {
    const headers = buildFrontendSecurityHeaders({ isDev: false })

    expect(headers['Content-Security-Policy-Report-Only']).toBeDefined()
    expect(headers['Content-Security-Policy']).toBeUndefined()
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(headers['Referrer-Policy']).toBe('no-referrer')
    expect(headers['Permissions-Policy']).toBe(
      'camera=(), microphone=(), geolocation=()',
    )
    expect(headers['Cross-Origin-Opener-Policy']).toBe(
      'same-origin-allow-popups',
    )
  })
})
