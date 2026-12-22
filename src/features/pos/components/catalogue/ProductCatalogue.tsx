import { useEffect, useState } from 'react'
import { fetchCategories } from '@/features/catalogue/api'
import type { Category } from '@/types/api'
import type { PosProduct } from '@/features/pos/types'
import { ProductGrid } from './ProductGrid'
import { ProductSearch } from './ProductSearch'

interface ProductCatalogueProps {
  products: PosProduct[]
  isLoading: boolean
  error: string | null
  pagination: {
    page: number
    totalPages: number
    totalItems: number
  }
  onSearchChange: (query: string) => void
  onCategoryChange: (categoryId: string) => void
  onPageChange: (page: number) => void
  onProductSelect: (product: PosProduct) => void
  searchInputRef: React.RefObject<HTMLInputElement | null>
  searchQuery: string
  debouncedQuery: string
  categoryId: string
  onRetry: () => void
  formatMoney: (amount: number | string) => string
}

export function ProductCatalogue({
  products,
  isLoading,
  error,
  pagination,
  onSearchChange,
  onCategoryChange,
  onPageChange,
  onProductSelect,
  searchInputRef,
  searchQuery,
  debouncedQuery,
  categoryId,
  onRetry,
  formatMoney,
}: ProductCatalogueProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setCategoriesLoading(true)
    fetchCategories(controller.signal)
      .then((data) => {
        if (!active) return
        setCategories((data ?? []).filter((c) => c.isActive))
        setCategoriesError(null)
      })
      .catch((err: unknown) => {
        if (!active || err instanceof DOMException) return
        setCategoriesError(err instanceof Error ? err.message : 'Failed to load categories.')
        setCategories([])
      })
      .finally(() => {
        if (active) setCategoriesLoading(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const totalProducts = products.length
  const selectedCategoryName = categoryId
    ? categories.find((c) => c.id === categoryId)?.name ?? 'Category'
    : 'All Products'

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-gray-50/50">
      {/* Catalogue Toolbar */}
      <div className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-baseline gap-3">
          <h2 className="text-base font-bold text-gray-900">Products</h2>
          <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-gray-600">
            {pagination.totalItems > 0 ? pagination.totalItems : totalProducts}
          </span>
          {categoryId ? (
            <span className="text-xs font-medium text-gray-500">in {selectedCategoryName}</span>
          ) : null}
        </div>
        <ProductSearch
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          searchInputRef={searchInputRef}
        />
      </div>

      {/* Category filters */}
      <div className="shrink-0 border-b border-gray-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => onCategoryChange('')}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              categoryId === ''
                ? 'bg-gray-900 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Products
          </button>
          {categoriesLoading ? (
            <span className="px-2 text-xs text-gray-400">Loading categories…</span>
          ) : categoriesError ? (
            <span className="px-2 text-xs text-amber-700">Categories unavailable</span>
          ) : (
            categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => onCategoryChange(category.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  categoryId === category.id
                    ? 'bg-gray-900 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category.name}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Product Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 15 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white"
              >
                <div className="aspect-square bg-gray-100" />
                <div className="space-y-2 p-3">
                  <div className="h-4 w-4/5 rounded bg-gray-100" />
                  <div className="h-3 w-2/5 rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-red-200 bg-red-50/50 p-6 text-center">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <button
              onClick={onRetry}
              className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center">
            <div className="grid size-12 place-items-center rounded-full bg-gray-50 text-gray-400">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">No products found</p>
              <p className="mt-1 text-xs text-gray-500">
                {debouncedQuery
                  ? `No results for "${debouncedQuery}"`
                  : categoryId
                    ? `No products in ${selectedCategoryName}.`
                    : 'No products in catalogue'}
              </p>
            </div>
          </div>
        ) : (
          <ProductGrid products={products} onSelect={onProductSelect} formatMoney={formatMoney} />
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex h-14 shrink-0 items-center justify-between border-t border-gray-200 bg-white px-4 sm:px-6">
          <button
            onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
            disabled={pagination.page <= 1}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm font-medium tabular-nums text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
            disabled={pagination.page >= pagination.totalPages}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </section>
  )
}
