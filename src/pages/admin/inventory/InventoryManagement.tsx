import { useMemo, useState } from 'react'
import { Search, Warehouse } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { AdminCard, AdminCardBody, AdminCardHeader } from '@/components/admin/AdminCard'
import { SelectField, TextField } from '@/components/account/Field'
import { Skeleton } from '@/components/account/Skeleton'
import { EmptyState, ErrorState } from '@/components/account/States'
import { Action } from '@/components/ui/Action'
import { InventorySummary } from '@/features/adminDashboard/components/InventorySummary'
import { InventoryMovementPanel } from '@/features/adminProducts/components/InventoryMovementPanel'
import { stockStatus } from '@/features/adminProducts/inventoryStatus'
import { ProductSelector } from '@/features/adminProducts/components/ProductSelector'
import {
  fetchAdminInventory,
  fetchAdminProductOptions,
} from '@/features/adminProducts/subresourcesApi'
import { fetchStockAlerts } from '@/features/adminDashboard/api'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { toUserMessage } from '@/lib/api/errors'
import type {
  Inventory,
  Product,
  ProductOptionsConfiguration,
  ProductVariantMatrixRecord,
  StockAlertsResponse,
} from '@/types/api'

type StockFilter = 'all' | 'in' | 'low' | 'out'

const STOCK_FILTERS: Array<{ value: StockFilter; label: string }> = [
  { value: 'all', label: 'All stock statuses' },
  { value: 'in', label: 'In stock' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' },
]

/** The same thresholds the server and the movement panel use. */
const matchesStockFilter = (
  inventory: Pick<Inventory, 'available'> | null,
  filter: StockFilter,
): boolean => {
  if (filter === 'all') return true
  if (inventory === null) return false

  const tone = stockStatus(inventory.available).variant
  return (
    (filter === 'in' && tone === 'success') ||
    (filter === 'low' && tone === 'warning') ||
    (filter === 'out' && tone === 'danger')
  )
}

const variantLabel = (variant: ProductVariantMatrixRecord): string => {
  const label = variant.options.map((option) => option.optionValue).join(' / ')
  return label === '' ? 'Default variant' : label
}

const variantTitle = (variant: ProductVariantMatrixRecord): string => {
  const title = variant.options
    .map((option) => `${option.optionName}: ${option.optionValue}`)
    .join(' · ')
  return title === '' ? 'Default variant' : title
}

export default function InventoryManagement() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null)
  const [skuQuery, setSkuQuery] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')

  const summary = useAsyncResource<StockAlertsResponse>(
    (signal) => fetchStockAlerts({ page: 1, limit: 10, status: 'all' }, signal),
    [],
  )

  const options = useAsyncResource<ProductOptionsConfiguration | null>(
    (signal) =>
      selectedProduct
        ? fetchAdminProductOptions(selectedProduct.id, signal)
        : Promise.resolve(null),
    [selectedProduct?.id],
  )

  const inventory = useAsyncResource<Inventory | null>(
    (signal) =>
      selectedProduct && selectedVariantId
        ? fetchAdminInventory(selectedProduct.id, selectedVariantId, signal)
        : Promise.resolve(null),
    [selectedProduct?.id, selectedVariantId],
  )

  // A response for a product/variant the operator already navigated away from
  // must not be shown against the new selection while the next request runs.
  const configuration =
    selectedProduct !== null && options.data?.productId === selectedProduct.id
      ? options.data
      : undefined
  const currentInventory =
    selectedVariantId !== null &&
    inventory.data?.variantId === selectedVariantId
      ? inventory.data
      : null

  const optionsPending =
    selectedProduct !== null &&
    (options.isLoading ||
      (options.isRefreshing && configuration === undefined))
  const inventoryPending =
    selectedVariantId !== null &&
    (inventory.isLoading ||
      (inventory.isRefreshing && currentInventory === null))

  const variants = configuration?.variants
  const selectedVariant =
    variants?.find((variant) => variant.id === selectedVariantId) ?? null

  const filteredVariants = useMemo(() => {
    const term = skuQuery.trim().toLowerCase()
    return (variants ?? []).filter(
      (variant) =>
        (term === '' || variant.sku.toLowerCase().includes(term)) &&
        matchesStockFilter(variant.inventory, stockFilter),
    )
  }, [variants, skuQuery, stockFilter])

  const selectProduct = (product: Product) => {
    setSelectedProduct(product)
    setSelectedVariantId(null)
    setSkuQuery('')
    setStockFilter('all')
  }

  const selectVariant = (variantId: string) => {
    setSelectedVariantId(variantId)
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Inventory Management"
        description="Manage product variant stock, stock movements, and inventory history."
        action={
          <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-[12px] font-medium text-graphite">
            <Warehouse size={15} strokeWidth={1.8} aria-hidden />
            Stock workspace
          </span>
        }
      />

      <section aria-label="Inventory overview">
        {summary.error !== undefined ? (
          <ErrorState
            message={toUserMessage(summary.error)}
            onRetry={summary.refetch}
          />
        ) : (
          <InventorySummary
            summary={summary.data?.summary}
            loading={summary.isLoading}
            showTotal
          />
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:items-start">
        <div className="space-y-6">
          <AdminCard>
            <AdminCardHeader
              title="Find a product"
              description="Search the catalogue by product name or slug, then pick a variant."
            />
            <AdminCardBody>
              <ProductSelector
                placeholder="Search products by name or slug"
                onSelect={selectProduct}
              />
              {selectedProduct !== null && (
                <p className="mt-4 border-t border-line-soft pt-4 text-[12.5px] text-graphite">
                  Selected product:{' '}
                  <span className="font-medium text-ink">
                    {selectedProduct.name}
                  </span>
                </p>
              )}
            </AdminCardBody>
          </AdminCard>

          {selectedProduct !== null && (
            <AdminCard>
              <AdminCardHeader
                title="Product variants"
                description={`Stock levels for ${selectedProduct.name}. Choose a variant to manage.`}
              />
              <AdminCardBody>
                {optionsPending ? (
                  <div className="space-y-2" role="status" aria-busy="true">
                    <span className="sr-only">Loading product variants</span>
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                ) : options.error !== undefined ? (
                  <ErrorState
                    message={toUserMessage(options.error)}
                    onRetry={options.refetch}
                  />
                ) : (variants?.length ?? 0) === 0 ? (
                  <EmptyState
                    align="left"
                    eyebrow="No variants"
                    title="This product has no variants yet"
                    description="Create the product's variants before recording stock movements."
                    action={
                      <Action
                        to={`/admin/products/${selectedProduct.id}`}
                        variant="outline"
                        size="sm"
                      >
                        Open product
                      </Action>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem] sm:items-end">
                      <TextField
                        name="inventory-variant-search"
                        label="Variant / SKU search"
                        placeholder="Search by SKU"
                        value={skuQuery}
                        onChange={(event) => setSkuQuery(event.target.value)}
                        autoComplete="off"
                      />
                      <SelectField
                        name="inventory-stock-filter"
                        label="Stock status"
                        value={stockFilter}
                        onChange={(event) =>
                          setStockFilter(event.target.value as StockFilter)
                        }
                      >
                        {STOCK_FILTERS.map((filter) => (
                          <option key={filter.value} value={filter.value}>
                            {filter.label}
                          </option>
                        ))}
                      </SelectField>
                    </div>

                    <p className="text-[12px] text-graphite" aria-live="polite">
                      {filteredVariants.length} variant
                      {filteredVariants.length === 1 ? '' : 's'} shown
                    </p>

                    {filteredVariants.length === 0 ? (
                      <EmptyState
                        align="left"
                        eyebrow="No matches"
                        title="No variants match these filters"
                        description="Try another SKU or stock status, or clear the search."
                        action={
                          <Action
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSkuQuery('')
                              setStockFilter('all')
                            }}
                          >
                            Clear filters
                          </Action>
                        }
                      />
                    ) : (
                      <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto border border-line bg-paper">
                        {filteredVariants.map((variant) => {
                          const isSelected = variant.id === selectedVariantId
                          const status =
                            variant.inventory === null
                              ? null
                              : stockStatus(variant.inventory.available)

                          return (
                            <li key={variant.id}>
                              <button
                                type="button"
                                onClick={() => selectVariant(variant.id)}
                                aria-pressed={isSelected}
                                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                                  isSelected
                                    ? 'bg-bone'
                                    : 'hover:bg-bone/50'
                                }`}
                              >
                                <span
                                  aria-hidden
                                  className={`size-2.5 shrink-0 rounded-full border ${
                                    isSelected
                                      ? 'border-ink bg-ink'
                                      : 'border-graphite/50'
                                  }`}
                                />
                                <span className="min-w-0 flex-1">
                                  <span
                                    className="block truncate text-[13px] font-medium text-ink"
                                    title={variantTitle(variant)}
                                  >
                                    {variantLabel(variant)}
                                  </span>
                                  <span className="mt-0.5 block font-mono text-[11px] text-graphite">
                                    {variant.sku}
                                  </span>
                                </span>
                                <span className="shrink-0 text-right">
                                  {status === null ? (
                                    <AdminBadge size="sm">No stock row</AdminBadge>
                                  ) : (
                                    <AdminBadge size="sm" variant={status.variant}>
                                      {status.label}
                                    </AdminBadge>
                                  )}
                                  <span className="mt-1 block font-mono text-[11px] tabular-nums text-graphite">
                                    {variant.inventory === null
                                      ? 'Not stocked'
                                      : `${variant.inventory.available} available`}
                                  </span>
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </AdminCardBody>
            </AdminCard>
          )}
        </div>

        <AdminCard>
          <AdminCardHeader
            title="Inventory details"
            description={
              selectedProduct !== null && selectedVariant !== null
                ? `${selectedProduct.name} · ${selectedVariant.sku}`
                : 'Physical, reserved and available stock, plus the full movement history.'
            }
            action={
              selectedProduct !== null ? (
                <Action
                  to={`/admin/products/${selectedProduct.id}`}
                  variant="outline"
                  size="sm"
                >
                  Open product
                </Action>
              ) : undefined
            }
          />
          <AdminCardBody>
            {selectedProduct === null ? (
              <EmptyState
                align="left"
                eyebrow="No product selected"
                title="Choose a product to get started"
                description="Search the catalogue on the left and pick a product. Its variants and their stock will appear here."
              />
            ) : selectedVariant === null ? (
              optionsPending ? (
                <div className="space-y-3" role="status" aria-busy="true">
                  <span className="sr-only">Loading inventory details</span>
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : options.error !== undefined ? (
                <ErrorState
                  message={toUserMessage(options.error)}
                  onRetry={options.refetch}
                />
              ) : (
                <EmptyState
                  align="left"
                  eyebrow="No variant selected"
                  title="Select a variant"
                  description="Choose a variant from the list on the left to view its stock and record movements."
                  action={
                    <span className="inline-flex items-center gap-2 text-[12.5px] text-graphite">
                      <Search size={14} strokeWidth={1.8} aria-hidden />
                      Use the SKU search to narrow the list.
                    </span>
                  }
                />
              )
            ) : inventoryPending ? (
              <div className="space-y-3" role="status" aria-busy="true">
                <span className="sr-only">Loading variant inventory</span>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : inventory.error !== undefined ? (
              <ErrorState
                message={toUserMessage(inventory.error)}
                onRetry={inventory.refetch}
              />
            ) : (
              <InventoryMovementPanel
                key={`${selectedProduct.id}:${selectedVariant.id}`}
                productId={selectedProduct.id}
                variantId={selectedVariant.id}
                inventory={currentInventory}
                onChanged={() => {
                  inventory.refetch()
                  options.refetch()
                }}
              />
            )}
          </AdminCardBody>
        </AdminCard>
      </div>
    </div>
  )
}
