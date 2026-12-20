import { useState, useMemo, useCallback } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCollectionDetail } from '@/features/collections/useCollections'
import { useCategories } from '@/features/catalogue/useCatalogue'
import { fetchImagesForProducts } from '@/features/catalogue/api'
import { toPieces } from '@/features/catalogue/present'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { ProductFiltersSidebar, type FilterState } from '@/components/product/ProductFiltersSidebar'
import { MobileFilterDrawer } from '@/components/product/MobileFilterDrawer'
import { ProductFilterToolbar } from '@/components/product/ProductFilterToolbar'
import { ProductCard } from '@/components/product/ProductCard'
import { ProductGridSkeleton, ProductNotice } from '@/components/product/ProductStates'
import { Action } from '@/components/ui/Action'
import { Marquee } from '@/components/home/Marquee'
import { toUserMessage } from '@/lib/api/errors'
import type { PublicProductSortOption } from '@/types/productsFilter'
import type { CategoryFilterOption, ProductFilterOptions } from '@/types/productsFilter'
import type { CataloguePiece } from '@/types'
import type { Category as ApiCategory } from '@/types/api/catalogue'

interface CollectionFilters extends FilterState {
  category?: string
}

export default function CollectionDetails() {
  const { slug } = useParams<{ slug: string }>()
  const [params, setParams] = useSearchParams()
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  const search = params.get('search') ?? ''
  const sortBy = (params.get('sortBy') as PublicProductSortOption) || 'newest'
  const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1)

  const detail = useCollectionDetail(slug, page)
  const categories = useCategories()

  const filters: CollectionFilters = useMemo(() => {
    const minPriceRaw = params.get('minPrice')
    const maxPriceRaw = params.get('maxPrice')
    const inStockRaw = params.get('inStock')

    return {
      category: params.get('category') ?? undefined,
      minPrice:
        minPriceRaw && !Number.isNaN(Number(minPriceRaw))
          ? Number(minPriceRaw)
          : undefined,
      maxPrice:
        maxPriceRaw && !Number.isNaN(Number(maxPriceRaw))
          ? Number(maxPriceRaw)
          : undefined,
      size: params.get('size') ?? undefined,
      color: params.get('color') ?? undefined,
      inStock:
        inStockRaw === 'true' ? true : inStockRaw === 'false' ? false : undefined,
    }
  }, [params])

  const pieces = useAsyncResource<CataloguePiece[] | undefined>(
    async (signal) => {
      const products = detail.data?.products
      if (!products || !categories.data) return undefined
      const images = await fetchImagesForProducts(products, signal)
      return toPieces(products, categories.data, images)
    },
    [detail.data?.collection.id, page, categories.data],
  )

  const filterOptions = useMemo((): ProductFilterOptions => {
    const cats = categories.data as ApiCategory[] | undefined
    return {
      categories: (cats ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        count: 0,
      })) as CategoryFilterOption[],
      sizes: [],
      colors: [],
      priceRange: { min: 0, max: 1000 },
    }
  }, [categories.data])

  const activeCategoryName = useMemo(() => {
    if (!filters.category) return undefined
    const match = categories.data?.find(
      (c) => c.slug === filters.category || c.id === filters.category,
    )
    return match?.name ?? filters.category
  }, [filters.category, categories.data])

  const hasAnyFilter = Boolean(
    search ||
      filters.category ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.size ||
      filters.color ||
      filters.inStock !== undefined,
  )

  const updateQuery = useCallback(
    (
      updates: Record<string, string | number | boolean | undefined | null>,
      resetPage = true,
    ) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (resetPage) next.delete('page')
          for (const [key, val] of Object.entries(updates)) {
            if (val === undefined || val === null || val === '') next.delete(key)
            else next.set(key, String(val))
          }
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const handleFilterChange = useCallback(
    (newFilters: Partial<CollectionFilters>) => updateQuery(newFilters, true),
    [updateQuery],
  )

  const handleSearchChange = useCallback(
    (newSearch: string) =>
      updateQuery({ search: newSearch.trim() || undefined }, true),
    [updateQuery],
  )

  const handleSortChange = useCallback(
    (newSort: PublicProductSortOption) =>
      updateQuery({ sortBy: newSort === 'newest' ? undefined : newSort }, true),
    [updateQuery],
  )

  const handleRemoveFilter = useCallback(
    (key: keyof CollectionFilters) => updateQuery({ [key]: undefined }, true),
    [updateQuery],
  )

  const handleClearAll = useCallback(() => {
    setParams(slug === undefined ? {} : { collection: slug }, { replace: true })
  }, [setParams, slug])

  const handlePageChange = useCallback(
    (newPage: number) => {
      const totalPages = detail.data?.pagination?.totalPages ?? 1
      if (newPage < 1 || (totalPages > 0 && newPage > totalPages)) return
      updateQuery({ page: newPage > 1 ? newPage : undefined }, false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [detail.data?.pagination?.totalPages, updateQuery],
  )

  const filteredPieces = useMemo(() => {
    let result = pieces.data ?? []

    if (filters.category) {
      result = result.filter((piece) => piece.categorySlug === filters.category)
    }
    if (filters.minPrice !== undefined) {
      result = result.filter((piece) => Number(piece.price) >= filters.minPrice!)
    }
    if (filters.maxPrice !== undefined) {
      result = result.filter((piece) => Number(piece.price) <= filters.maxPrice!)
    }
    if (filters.inStock !== undefined) {
      result = result.filter((piece) => piece.isAvailable === filters.inStock)
    }
    return result
  }, [pieces.data, filters])

  if (detail.error !== undefined) {
    return (
      <ProductNotice
        eyebrow="Collections"
        title="Collection unavailable"
        message={toUserMessage(detail.error)}
        action={
          <Action to="/shop" size="sm">
            Browse the shop
          </Action>
        }
      />
    )
  }

  if (detail.isLoading || !detail.data) {
    return (
      <div className="container-editorial pt-32 pb-24">
        <ProductGridSkeleton count={8} columns={4} />
      </div>
    )
  }

  const { collection, pagination } = detail.data
  const totalPieces = pagination?.total ?? collection.productCount ?? 0

  return (
    <div className="w-full max-w-full overflow-x-hidden bg-canvas text-ink">
      {/* Typographic Hero — NO cover photo */}
      <header className="relative overflow-hidden border-b border-line-soft bg-paper">
        {/* Giant faint watermark of collection title */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
        >
          <span className="whitespace-nowrap text-[32vw] font-black uppercase leading-none tracking-tighter text-black/[0.025] sm:text-[24vw] lg:text-[20vw]">
            {collection.title}
          </span>
        </div>

        <div className="container-editorial relative z-10 py-16 sm:py-20 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-4xl"
          >
            <span className="label-micro text-graphite">Curated collection</span>

            <motion.h1
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.95,
                delay: 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="type-display mt-4 break-words text-[clamp(2.6rem,11vw,6rem)] leading-[0.88] tracking-tight"
            >
              {collection.title}
            </motion.h1>

            {collection.description && (
              <motion.p
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.95,
                  delay: 0.18,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="mt-5 max-w-xl text-[14px] leading-[1.8] text-graphite sm:text-[15px]"
              >
                {collection.description}
              </motion.p>
            )}

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.95,
                delay: 0.28,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="mt-7 flex flex-wrap items-center gap-3 border-t border-line-soft pt-5"
            >
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
                {totalPieces} {totalPieces === 1 ? 'piece' : 'pieces'}
              </span>
              <span className="text-ash">·</span>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-graphite">
                Release 2026
              </span>
            </motion.div>
          </motion.div>
        </div>
      </header>

      <Marquee reverse duration={56} className="my-10 sm:my-14" />

      {/* Main Content */}
      <main className="container-editorial pb-20 sm:pb-24">
        <ProductFilterToolbar
          search={search}
          onSearchChange={handleSearchChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          totalCount={pagination?.total ?? 0}
          displayedCount={filteredPieces.length}
          filters={filters}
          onRemoveFilter={handleRemoveFilter}
          onClearAll={handleClearAll}
          onOpenMobileFilters={() => setMobileDrawerOpen(true)}
          categoryName={activeCategoryName}
        />

        <div className="mt-6 sm:mt-8 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10 xl:gap-12">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <ProductFiltersSidebar
                filterOptions={filterOptions}
                filters={filters}
                onFilterChange={handleFilterChange}
                onClearAll={handleClearAll}
              />
            </div>
          </aside>

          {/* Product Cards Column */}
          <div className="min-w-0">
            {pieces.error !== undefined && (
              <ProductNotice
                eyebrow={collection.title}
                title="Products unavailable"
                message={toUserMessage(pieces.error)}
              />
            )}

            {!pieces.error && pieces.isLoading && filteredPieces.length === 0 && (
              <ProductGridSkeleton count={8} columns={4} />
            )}

            {!pieces.error && !pieces.isLoading && filteredPieces.length === 0 && (
              <section className="py-14 text-center sm:py-16">
                <div className="mx-auto max-w-md rounded-2xl border border-line bg-paper p-6 sm:p-10">
                  <span className="label-micro text-ash">No exact matches</span>
                  <h2 className="type-display mt-3 text-2xl sm:text-3xl">
                    No products found
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-graphite">
                    {hasAnyFilter
                      ? 'No items matched your current filter and search criteria. Try removing some filters or widening your price range.'
                      : 'This collection does not have any published pieces at the moment.'}
                  </p>
                  {hasAnyFilter && (
                    <div className="mt-5 flex justify-center">
                      <Action size="sm" variant="solid" onClick={handleClearAll}>
                        Reset all filters
                      </Action>
                    </div>
                  )}
                </div>
              </section>
            )}

            {!pieces.error && filteredPieces.length > 0 && (
              <div
                className={`transition-opacity duration-300 ${
                  pieces.isLoading ? 'opacity-60' : 'opacity-100'
                }`}
              >
                <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12 xl:grid-cols-4">
                  {filteredPieces.map((piece, index) => (
                    <ProductCard
                      key={piece.id}
                      piece={piece}
                      index={index}
                      priority={index < 4}
                    />
                  ))}
                </div>

                {pagination && pagination.totalPages > 1 && (
                  <nav
                    aria-label="Pagination"
                    className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 sm:mt-16 sm:flex-row sm:pt-8"
                  >
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-graphite">
                      Page <span className="font-bold text-ink">{page}</span> of{' '}
                      <span className="font-bold text-ink">
                        {pagination.totalPages}
                      </span>
                    </p>

                    <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                      <button
                        type="button"
                        onClick={() => handlePageChange(page - 1)}
                        disabled={page <= 1}
                        className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-paper px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Previous page"
                      >
                        <ChevronLeft size={14} />
                        <span>Previous</span>
                      </button>

                      <div className="hidden items-center gap-1 sm:flex">
                        {Array.from(
                          { length: pagination.totalPages },
                          (_, i) => i + 1,
                        )
                          .filter(
                            (p) =>
                              p === 1 ||
                              p === pagination.totalPages ||
                              Math.abs(p - page) <= 1,
                          )
                          .reduce<(number | 'ellipsis')[]>(
                            (acc, cur, idx, arr) => {
                              if (idx > 0 && cur - (arr[idx - 1] as number) > 1) {
                                acc.push('ellipsis')
                              }
                              acc.push(cur)
                              return acc
                            },
                            [],
                          )
                          .map((item, idx) => {
                            if (item === 'ellipsis') {
                              return (
                                <span
                                  key={`ellipsis-${idx}`}
                                  className="px-1 font-mono text-xs text-graphite"
                                >
                                  …
                                </span>
                              )
                            }
                            const isCurrent = item === page
                            return (
                              <button
                                key={item}
                                type="button"
                                onClick={() => handlePageChange(item)}
                                aria-current={isCurrent ? 'page' : undefined}
                                className={`grid size-9 place-items-center rounded-lg border font-mono text-xs uppercase transition-colors ${
                                  isCurrent
                                    ? 'border-ink bg-ink font-bold text-paper'
                                    : 'border-line bg-paper text-ink hover:border-ink'
                                }`}
                              >
                                {item}
                              </button>
                            )
                          })}
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePageChange(page + 1)}
                        disabled={page >= pagination.totalPages}
                        className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-paper px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Next page"
                      >
                        <span>Next</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </nav>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <MobileFilterDrawer
        isOpen={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        filterOptions={filterOptions}
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearAll={handleClearAll}
        totalResults={pagination?.total ?? 0}
      />

      <section className="container-editorial pb-10 sm:pb-12">
        <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between sm:pt-8">
          <p className="max-w-md font-mono text-[10.5px] leading-relaxed tracking-[0.12em] text-graphite uppercase sm:text-[11px]">
            Curated garments and bespoke accessories. All orders are inspected
            and dispatched directly from the studio.
          </p>
          <span className="label-micro text-graphite">
            Collection Release 2026
          </span>
        </div>
      </section>
    </div>
  )
}