import { useState, useCallback, useEffect, useMemo } from 'react'
import { fetchPosVariants } from '../api'
import { groupAndFinalizeVariants } from '../utils'
import type { PosVariantsResponse, PosProduct, PosVariantQuery } from '../types'

const SEARCH_DEBOUNCE_MS = 200
const PAGE_SIZE = 15

const requestKeyFor = (query: string, categoryId: string, page: number, reloadToken: number) =>
  `${reloadToken}:${page}:${categoryId}:${query}`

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
  categoryId: string
  setSearchQuery: (query: string) => void
  setCategoryId: (categoryId: string) => void
  setPage: (page: number) => void
  refresh: () => void
}

export function usePOSCatalogue(initialQuery?: PosVariantQuery): UsePOSCatalogueReturn {
  const [searchQuery, setSearchQuery] = useState(initialQuery?.query ?? '')
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery?.query ?? '')
  const [categoryId, setCategoryIdState] = useState(initialQuery?.categoryId ?? '')
  const [page, setPage] = useState(initialQuery?.page ?? 1)
  const [reloadToken, setReloadToken] = useState(0)
  const [catalogueState, setCatalogueState] = useState<CatalogueState>(() => ({
    requestKey: requestKeyFor(initialQuery?.query ?? '', initialQuery?.categoryId ?? '', initialQuery?.page ?? 1, 0),
    data: null,
    error: null,
  }))

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery((current) => {
        if (current === searchQuery) {
          return current
        }
        setPage(1)
        return searchQuery
      })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const setCategoryId = useCallback((next: string) => {
    setCategoryIdState((current) => {
      if (current === next) return current
      setPage(1)
      return next
    })
  }, [])

  const requestKey = useMemo(
    () => requestKeyFor(debouncedQuery, categoryId, page, reloadToken),
    [debouncedQuery, categoryId, page, reloadToken],
  )

  useEffect(() => {
    const abortController = new AbortController()
    let active = true

    fetchPosVariants(
      {
        query: debouncedQuery,
        categoryId: categoryId || undefined,
        page,
        limit: PAGE_SIZE,
        groupBy: 'product',
      },
      abortController.signal,
    )
      .then((payload) => {
        if (!active) return
        setCatalogueState({ requestKey, data: payload, error: null })
      })
      .catch((err: unknown) => {
        if (!active || err instanceof DOMException) return
        setCatalogueState({
          requestKey,
          data: null,
          error: err instanceof Error ? err.message : 'Failed to load products.',
        })
      })

    return () => {
      active = false
      abortController.abort()
    }
  }, [requestKey, debouncedQuery, categoryId, page])

  const currentData = catalogueState.requestKey === requestKey ? catalogueState.data : null
  const products = useMemo(
    () => (currentData ? groupAndFinalizeVariants(currentData.items) : []),
    [currentData],
  )

  const refresh = useCallback(() => {
    setReloadToken((prev) => prev + 1)
  }, [])

  return {
    products,
    isLoading: catalogueState.requestKey !== requestKey,
    error: catalogueState.requestKey === requestKey ? catalogueState.error : null,
    pagination: {
      page,
      totalPages: currentData?.pagination.totalPages ?? 0,
      totalItems: currentData?.pagination.total ?? 0,
    },
    searchQuery,
    debouncedQuery,
    categoryId,
    setSearchQuery,
    setCategoryId,
    setPage,
    refresh,
  }
}
