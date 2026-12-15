import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearAccessToken,
  hasUsableAccessToken,
  readAccessToken,
  readSessionSnapshot,
  readTokenGeneration,
  writeAccessToken,
} from './session'

describe('in-memory session store', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
    clearAccessToken()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    clearAccessToken()
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  it('stores accessToken, expiresAt, and generation in memory only', () => {
    const initialGen = readTokenGeneration()

    writeAccessToken('mem-token-1', '15m')

    expect(readAccessToken()).toBe('mem-token-1')
    expect(hasUsableAccessToken()).toBe(true)
    expect(readTokenGeneration()).toBe(initialGen + 1)
    expect(readSessionSnapshot()).toEqual({
      accessToken: 'mem-token-1',
      generation: initialGen + 1,
    })
    expect(window.localStorage.getItem('ctrl.session.v1')).toBeNull()
    expect(window.localStorage.length).toBe(0)
    expect(window.sessionStorage.length).toBe(0)
  })

  it('treats expired in-memory tokens as unusable until refreshed', () => {
    const realNow = Date.now()
    vi.spyOn(Date, 'now').mockReturnValueOnce(realNow - 120_000)
    writeAccessToken('expired-mem-token', '10s')

    expect(readAccessToken()).toBe('expired-mem-token')
    expect(hasUsableAccessToken()).toBe(false)
  })

  it('clears the in-memory token and removes any legacy localStorage session key', () => {
    window.localStorage.setItem('ctrl.session.v1', JSON.stringify({ accessToken: 'legacy' }))
    writeAccessToken('mem-token-2', 900)
    const genAfterWrite = readTokenGeneration()

    clearAccessToken()

    expect(readAccessToken()).toBeNull()
    expect(hasUsableAccessToken()).toBe(false)
    expect(readTokenGeneration()).toBe(genAfterWrite + 1)
    expect(window.localStorage.getItem('ctrl.session.v1')).toBeNull()
  })
})
