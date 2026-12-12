import { useState, useCallback, useEffect, useMemo } from 'react'
import { fetchPosVariants } from '../api'
import { groupAndFinalizeVariants } from '../utils'
import type { PosVariantsResponse, PosProduct, PosVariantQuery } from '../types'

const SEARCH_DEBOUNCE_MS = 200
const PAGE_SIZE = 30

const requestKeyFor = (query: string, page: number, reloadToken: number) =>
  `${reloadToken}:${page}:${query}`

interface CatalogueState {
  requestKey: string
  data: PosVariantsResponse | null
  error: string | null
}

export interface UsePOSCatalogueReturn {
  products: PosProduct[]
  isLoading: boolean
  error: string | null
  pagination: {
    page: number
    totalPages: number
    totalItems: number
  }
  searchQuery: string
  debouncedQuery: string
  setSearchQuery: (query: string) => void
  setPage: (page: number) => void
  refresh: () => void
}

export function usePOSCatalogue(initialQuery?: PosVariantQuery): UsePOSCatalogueReturn {
  const [searchQuery, setSearchQuery] = useState(initialQuery?.query ?? '')
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery?.query ?? '')
  const [page, setPage] = useState(initialQuery?.page ?? 1)
  const [reloadToken, setReloadToken] = useState(0)
  const [catalogueState, setCatalogueState] = useState<CatalogueState>({
    requestKey: '',
    data: null,
    error: null,
  })

  const requestKey = requestKeyFor(debouncedQuery, page, reloadToken)
  // While a newer request is in flight the previous response is stale, so the
  // catalogue reports itself as loading instead of rendering outdated stock.
  const isLoading = catalogueState.requestKey !== requestKey
  const catalogue = catalogueState.data
  const error = isLoading ? null : catalogueState.error

  // Debounce search and always return to the first page for a new term.
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedQuery(searchQuery)
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [searchQuery])

  // Fetch products. `reloadToken` lets callers refresh after a sale changed
  // stock without discarding the current search or page.
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const key = requestKeyFor(debouncedQuery, page, reloadToken)

    fetchPosVariants(
      { query: debouncedQuery || undefined, page, limit: PAGE_SIZE },
      controller.signal,
    )
      .then((data) => {
        if (!active) return
        setCatalogueState({ requestKey: key, data, error: null })
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof Error && err.name === 'AbortError') return
        setCatalogueState({ requestKey: key, data: null, error: 'Failed to load products' })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [debouncedQuery, page, reloadToken])

  const products = useMemo(
    () => (catalogue ? groupAndFinalizeVariants(catalogue.items) : []),
    [catalogue],
  )

  const refresh = useCallback(() => {
    setReloadToken((token) => token + 1)
  }, [])

  return {
    products,
    isLoading,
    error,
    pagination: {
      page,
      totalPages: catalogue?.pagination.totalPages ?? 1,
      totalItems: catalogue?.pagination.total ?? 0,
    },
    searchQuery,
    debouncedQuery,
    setSearchQuery,
    setPage,
    refresh,
  }
}
