import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const LEGACY_SESSION_KEY = 'ctrl.session.v1'
const IDB_KEY = 'current'

const res = (body: unknown, status = 200): Response =>
  ({
    ok: status < 300,
    status,
    text: async () => JSON.stringify(body),
  }) as Response

/** Shared IndexedDB stand-in: every simulated tab sees the same pending record. */
interface FakeIdbRequest {
  result: unknown
  onsuccess: (() => void) | null
  onerror: (() => void) | null
}
interface FakeOpenRequest extends FakeIdbRequest {
  onupgradeneeded: (() => void) | null
  onblocked: (() => void) | null
}

const installIdb = (): Map<string, unknown> => {
  const data = new Map<string, unknown>()
  const req = (value: unknown): FakeIdbRequest => {
    const request: FakeIdbRequest = { result: value, onsuccess: null, onerror: null }
    queueMicrotask(() => request.onsuccess?.())
    return request
  }
  const store = {
    get: (key: IDBValidKey) => req(data.get(String(key)) ?? null),
    put: (value: unknown, key?: IDBValidKey) => {
      data.set(String(key ?? IDB_KEY), value)
      return req(undefined)
    },
    delete: (key: IDBValidKey) => {
      data.delete(String(key))
      return req(undefined)
    },
  }
  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => store,
    transaction: () => ({ objectStore: () => store }),
    close: () => {},
  }
  vi.stubGlobal('indexedDB', {
    open: () => {
      const request: FakeOpenRequest = {
        result: db,
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      }
      queueMicrotask(() => request.onsuccess?.())
      return request
    },
  })
  return data
}

/** Each call is a fresh JS realm (isolated in-memory session) over shared browser state. */
const loadTab = async () => {
  vi.resetModules()
  const client = await import('./client')
  const refresh = await import('./refresh')
  const session = await import('./session')
  const operation = await import('./refresh-operation')
  return {
    apiRequest: client.apiRequest,
    refreshAccessToken: refresh.refreshAccessToken,
    readAccessToken: session.readAccessToken,
    readTokenGeneration: session.readTokenGeneration,
    writeAccessToken: session.writeAccessToken,
    clearAccessToken: session.clearAccessToken,
    onUnauthorized: session.onUnauthorized,
    readPendingOperation: operation.readPendingOperation,
  }
}

const installFetch = (handler: (url: string, init?: RequestInit) => Promise<Response>) => {
  const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) =>
    handler(String(url), init),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const keyFrom = (init: RequestInit | undefined): string =>
  (JSON.parse(String(init?.body)) as { operationKey: string }).operationKey

const waitFor = async (predicate: () => boolean): Promise<void> => {
  const deadline = Date.now() + 1000
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error('condition never became true')
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}

describe('cross-tab refresh coordination (in-memory tokens)', () => {
  let data: Map<string, unknown>

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    document.cookie = 'lomor_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    data = installIdb()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('two tabs refreshing at once serialize under the lock with valid operation keys and no storage writes', async () => {
    const keys: string[] = []
    let activeRefreshes = 0
    let maxConcurrentRefreshes = 0
    let cookieGeneration = 0

    installFetch(async (url, init) => {
      if (url.endsWith('/auth/refresh')) {
        activeRefreshes += 1
        maxConcurrentRefreshes = Math.max(maxConcurrentRefreshes, activeRefreshes)
        await new Promise((resolve) => setTimeout(resolve, 10))
        keys.push(keyFrom(init))
        cookieGeneration += 1
        activeRefreshes -= 1
        return res({ accessToken: `token-${cookieGeneration}`, expiresIn: '15m' })
      }
      return res({ ok: true })
    })
    const a = await loadTab()
    const b = await loadTab()

    const [first, second] = await Promise.all([a.refreshAccessToken(), b.refreshAccessToken()])

    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    expect(maxConcurrentRefreshes).toBe(1)
    expect(keys).toHaveLength(2)
    for (const key of keys) {
      expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/)
    }
    expect(a.readAccessToken()).not.toBeNull()
    expect(b.readAccessToken()).not.toBeNull()
    expect(localStorage.getItem(LEGACY_SESSION_KEY)).toBeNull()
    expect(localStorage.length).toBe(0)
    expect(data.size).toBe(0)
  })

  it('three tabs receiving 401 concurrently rotate sequentially without refresh reuse', async () => {
    let activeCookie = 'refresh-0'
    let activeRefreshes = 0
    let maxConcurrent = 0
    let refreshCalls = 0
    const issuedTokens = new Set<string>()
    const usedRefreshCookies = new Set<string>()

    installFetch(async (url, init) => {
      if (url.endsWith('/auth/refresh')) {
        activeRefreshes += 1
        maxConcurrent = Math.max(maxConcurrent, activeRefreshes)
        await new Promise((resolve) => setTimeout(resolve, 5))
        if (usedRefreshCookies.has(activeCookie)) {
          activeRefreshes -= 1
          return res({ code: 'REFRESH_TOKEN_REUSE', message: 'Reuse detected' }, 401)
        }
        usedRefreshCookies.add(activeCookie)
        refreshCalls += 1
        activeCookie = `refresh-${refreshCalls}`
        const accessToken = `new-token-${refreshCalls}`
        issuedTokens.add(accessToken)
        activeRefreshes -= 1
        return res({ accessToken, expiresIn: '15m' })
      }
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization
      const token = auth?.replace(/^Bearer /, '')
      return token !== undefined && issuedTokens.has(token)
        ? res({ ok: true })
        : res({ message: 'Unauthorized' }, 401)
    })

    const tabs = [await loadTab(), await loadTab(), await loadTab()]
    for (const tab of tabs) tab.writeAccessToken('old', 3600)

    const results = await Promise.all(tabs.map((tab) => tab.apiRequest('/p')))

    expect(results).toHaveLength(3)
    expect(maxConcurrent).toBe(1)
    expect(refreshCalls).toBe(3)
    for (const tab of tabs) {
      const token = tab.readAccessToken()
      expect(token).not.toBeNull()
      expect(issuedTokens.has(token ?? '')).toBe(true)
      expect(tab.readTokenGeneration()).toBe(2)
    }
    expect(localStorage.length).toBe(0)
  })

  it('isolates in-memory access tokens per tab and allows a newly opened tab to bootstrap via cookie rotation', async () => {
    let rotation = 0
    installFetch(async (url) => {
      if (url.endsWith('/auth/refresh')) {
        rotation += 1
        return res({ accessToken: `tab-token-${rotation}`, expiresIn: 900 })
      }
      return res({})
    })
    const a = await loadTab()
    const b = await loadTab()
    expect(a.readTokenGeneration()).toBe(0)

    expect((await a.refreshAccessToken()).ok).toBe(true)

    expect(a.readAccessToken()).toBe('tab-token-1')
    expect(a.readTokenGeneration()).toBe(1)
    expect(b.readAccessToken()).toBeNull()
    expect(b.readTokenGeneration()).toBe(0)
    expect(localStorage.getItem(LEGACY_SESSION_KEY)).toBeNull()

    expect((await b.refreshAccessToken()).ok).toBe(true)
    expect(b.readAccessToken()).toBe('tab-token-2')
    expect(b.readTokenGeneration()).toBe(1)
  })

  it('reuses the pending key after a reload while the first request was pending', async () => {
    const keys: string[] = []
    let failPending!: (reason: unknown) => void
    const pending = new Promise<Response>((_resolve, reject) => {
      failPending = reject
    })
    installFetch(async (url, init) => {
      if (!url.endsWith('/auth/refresh')) return res({})
      keys.push(keyFrom(init))
      if (keys.length === 1) return await pending
      return res({ accessToken: 'after-reload', expiresIn: '15m' })
    })
    const first = await loadTab()
    const inFlight = first.refreshAccessToken()
    await waitFor(() => keys.length === 1)
    const pendingRecord = await first.readPendingOperation()
    expect(pendingRecord?.operationKey).toBe(keys[0])

    // A reload creates a fresh module realm over the same still-pending IDB key.
    const reloaded = await loadTab()
    failPending(new Error('connection lost while the tab was reloading'))
    expect((await inFlight).ok).toBe(false)
    expect((await reloaded.refreshAccessToken()).ok).toBe(true)

    expect(keys).toHaveLength(2)
    expect(keys[1]).toBe(keys[0])
    expect(reloaded.readAccessToken()).toBe('after-reload')
    expect(localStorage.length).toBe(0)
  })

  it('retries after a timeout with the same operation key', async () => {
    const keys: string[] = []
    installFetch(async (url, init) => {
      if (!url.endsWith('/auth/refresh')) return res({})
      keys.push(keyFrom(init))
      if (keys.length === 1) throw new DOMException('timed out', 'AbortError')
      return res({ accessToken: 'retry-token', expiresIn: '15m' })
    })
    const tab = await loadTab()

    expect((await tab.refreshAccessToken()).ok).toBe(false)
    expect((await tab.refreshAccessToken()).ok).toBe(true)

    expect(keys).toHaveLength(2)
    expect(keys[1]).toBe(keys[0])
    expect(tab.readAccessToken()).toBe('retry-token')
  })

  it('a late 401 within the same tab reuses the newer token without another refresh', async () => {
    const authHeaders: (string | undefined)[] = []
    let releaseLate!: () => void
    const late = new Promise<void>((resolve) => {
      releaseLate = resolve
    })
    let refreshCalls = 0
    let unauthorized = 0
    installFetch(async (url, init) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1
        return res({ accessToken: 'fresh', expiresIn: '15m' })
      }
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization
      authHeaders.push(auth)
      if (auth === 'Bearer old') {
        await late
        return res({ message: 'Unauthorized' }, 401)
      }
      return res({ ok: true })
    })
    const tab = await loadTab()
    tab.writeAccessToken('old', 3600)
    tab.onUnauthorized(() => {
      unauthorized += 1
    })

    const staleRequest = tab.apiRequest('/p')
    await waitFor(() => authHeaders[0] === 'Bearer old')
    expect((await tab.refreshAccessToken()).ok).toBe(true)
    releaseLate()

    expect((await staleRequest) as { ok: true } | undefined).toBeDefined()
    expect(refreshCalls).toBe(1)
    expect(authHeaders).toEqual(['Bearer old', 'Bearer fresh'])
    expect(tab.readAccessToken()).toBe('fresh')
    expect(unauthorized).toBe(0)
  })

  it('a late 401 in another tab refreshes safely via cookie rotation without logging out either tab', async () => {
    const authHeaders: (string | undefined)[] = []
    let releaseLate!: () => void
    const late = new Promise<void>((resolve) => {
      releaseLate = resolve
    })
    let rotation = 0
    let unauthorized = 0
    installFetch(async (url, init) => {
      if (url.endsWith('/auth/refresh')) {
        rotation += 1
        return res({ accessToken: `fresh-${rotation}`, expiresIn: '15m' })
      }
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization
      authHeaders.push(auth)
      if (auth === 'Bearer old') {
        await late
        return res({ message: 'Unauthorized' }, 401)
      }
      return res({ ok: true })
    })
    const winner = await loadTab()
    const stale = await loadTab()
    winner.writeAccessToken('old', 3600)
    stale.writeAccessToken('old', 3600)
    stale.onUnauthorized(() => {
      unauthorized += 1
    })

    const staleRequest = stale.apiRequest('/p')
    await waitFor(() => authHeaders[0] === 'Bearer old')
    expect((await winner.refreshAccessToken()).ok).toBe(true)
    releaseLate()

    expect((await staleRequest) as { ok: true } | undefined).toBeDefined()
    expect(rotation).toBe(2)
    expect(winner.readAccessToken()).toBe('fresh-1')
    expect(stale.readAccessToken()).toBe('fresh-2')
    expect(unauthorized).toBe(0)
  })

  it('broadcasts only operation metadata and never credentials', async () => {
    document.cookie = 'lomor_csrf=secret-csrf-token'
    const posts = vi.spyOn(BroadcastChannel.prototype, 'postMessage')
    installFetch(async (url) =>
      url.endsWith('/auth/refresh')
        ? res({ accessToken: 'secret-new-access-token', expiresIn: '15m' })
        : res({}),
    )
    const tab = await loadTab()
    tab.writeAccessToken('secret-access-token', 3600)

    expect((await tab.refreshAccessToken()).ok).toBe(true)

    const messages = posts.mock.calls.map((call) => call[0] as Record<string, unknown>)
    expect(messages.map((message) => message.status)).toEqual(['pending', 'success'])
    for (const message of messages) {
      expect(Object.keys(message).sort()).toEqual(
        ['generation', 'operationId', 'status', 'timestamp'].sort(),
      )
    }
    const wire = JSON.stringify(messages)
    for (const secret of ['secret-access-token', 'secret-new-access-token', 'secret-csrf-token', 'lomor_refresh']) {
      expect(wire).not.toContain(secret)
    }
    expect(localStorage.length).toBe(0)
  })

  it('fails closed when Web Locks is unavailable', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(navigator, 'locks')
    const fetchMock = installFetch(async () => res({ accessToken: 'should-not-happen', expiresIn: '15m' }))
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })

    try {
      const tab = await loadTab()
      tab.writeAccessToken('keep-me', 3600)
      const outcome = await tab.refreshAccessToken()

      expect(outcome.ok).toBe(false)
      if (!outcome.ok) expect(outcome.error).toMatchObject({ code: 'REFRESH_COORDINATION_UNAVAILABLE' })
      expect(fetchMock).not.toHaveBeenCalled()
      expect(tab.readAccessToken()).toBe('keep-me')
    } finally {
      if (descriptor) Object.defineProperty(navigator, 'locks', descriptor)
    }
  })

  it('stops after one refresh when stale replays keep returning 401', async () => {
    let refreshCalls = 0
    installFetch(async (url) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1
        return res(
          {
            statusCode: 401,
            message: 'Invalid refresh session',
            code: 'REFRESH_REPLAY_STALE',
          },
          401,
        )
      }
      return res({ message: 'Unauthorized' }, 401)
    })
    const tab = await loadTab()
    tab.writeAccessToken('old', 3600)
    const expectedGen = tab.readTokenGeneration()

    await expect(tab.apiRequest('/p')).rejects.toMatchObject({ status: 401 })

    expect(refreshCalls).toBe(1)
    expect(tab.readAccessToken()).toBe('old')
    expect(tab.readTokenGeneration()).toBe(expectedGen)
  })
})
