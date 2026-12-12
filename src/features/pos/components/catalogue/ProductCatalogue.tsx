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
  onPageChange: (page: number) => void
  onProductSelect: (product: PosProduct) => void
  searchInputRef: React.RefObject<HTMLInputElement | null>
  searchQuery: string
  debouncedQuery: string
  onRetry: () => void
}

export function ProductCatalogue({
  products,
  isLoading,
  error,
  pagination,
  onSearchChange,
  onPageChange,
  onProductSelect,
  searchInputRef,
  searchQuery,
  debouncedQuery,
  onRetry,
}: ProductCatalogueProps) {
  const totalProducts = products.length

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-gray-50/50">
      {/* Catalogue Toolbar */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
        <div className="flex items-baseline gap-3">
          <h2 className="text-base font-bold text-gray-900">Products</h2>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
            {totalProducts}
          </span>
        </div>
        <ProductSearch
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          searchInputRef={searchInputRef}
        />
      </div>

      {/* Product Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse flex flex-col gap-2 rounded-xl border border-gray-100 p-3 bg-white"
              >
                <div className="aspect-square w-full rounded-lg bg-gray-100" />
                <div className="h-4 w-3/4 rounded bg-gray-100 mt-2" />
                <div className="h-3 w-1/2 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-red-500"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <p className="text-sm text-gray-500">Couldn't load products.</p>
            <button onClick={onRetry} className="text-sm font-semibold text-gray-900 underline">
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-gray-400"
            >
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
              <line x1="7" y1="7" x2="7.01" y2="7" />
            </svg>
            <p className="text-sm text-gray-500">No products match "{debouncedQuery}".</p>
          </div>
        ) : (
          <>
            <ProductGrid products={products} onSelect={onProductSelect} />

            {pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4 text-sm">
                <button
                  onClick={() => onPageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="h-9 rounded-lg border border-gray-300 bg-white px-4 font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="tabular-nums font-medium text-gray-500">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => onPageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="h-9 rounded-lg border border-gray-300 bg-white px-4 font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
