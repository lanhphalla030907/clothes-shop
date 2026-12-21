import { describe, expect, it } from 'vitest'
import vercelConfig from '../../../vercel.json'
import { API, resolveApiBaseUrl } from './config'

describe('API base URL configuration', () => {
  it('defaults to /api when VITE_API_BASE_URL is unset or blank', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('/api')
    expect(resolveApiBaseUrl('')).toBe('/api')
    expect(resolveApiBaseUrl('   ')).toBe('/api')
  })

  it('trims whitespace and strips trailing slashes', () => {
    expect(resolveApiBaseUrl('  /api/  ')).toBe('/api')
    expect(resolveApiBaseUrl('https://example.test/api///')).toBe('https://example.test/api')
  })

  it('ensures no API path already starts with /api to avoid duplicate prefixes', () => {
    for (const [key, path] of Object.entries(API)) {
      expect(path.startsWith('/'), `${key} should start with /`).toBe(true)
      expect(path.startsWith('/api/'), `${key} must not duplicate /api`).toBe(false)
      expect(path, `${key} must not equal /api`).not.toBe('/api')
    }
  })
})

describe('vercel.json rewrites', () => {
  it('routes /api/:path* to the backend before the SPA fallback rewrite', () => {
    const rewrites = vercelConfig.rewrites
    expect(Array.isArray(rewrites)).toBe(true)

    const apiIndex = rewrites.findIndex(
      (rule) =>
        rule.source === '/api/:path*' &&
        rule.destination === 'https://nest-clothes.onrender.com/:path*',
    )
    const spaIndex = rewrites.findIndex(
      (rule) => rule.source === '/(.*)' && rule.destination === '/index.html',
    )

    expect(apiIndex).toBeGreaterThanOrEqual(0)
    expect(spaIndex).toBeGreaterThanOrEqual(0)
    expect(apiIndex).toBeLessThan(spaIndex)
  })
})
