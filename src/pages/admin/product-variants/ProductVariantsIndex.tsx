import { useState } from 'react'
import { ArrowLeft, Check, Package } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { EmptyState, ErrorState } from '@/components/account/States'
import { SkeletonCard } from '@/components/account/Skeleton'
import { Action } from '@/components/ui/Action'
import { ProductSelector } from '@/features/adminProducts/components/ProductSelector'
import { ProductVariantsSection } from '@/features/adminProducts/components/ProductVariantsSection'
import { useAdminProducts } from '@/features/adminProducts/useAdminProducts'
import { toUserMessage } from '@/lib/api/errors'

export default function ProductVariantsIndex() {
  const products = useAdminProducts({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const list = products.data ?? []
  const selected = list.find((product) => product.id === selectedId) ?? null

  if (products.isLoading) {
    return (
      <div className="w-full space-y-6 sm:space-y-8">
        <AdminPageHeader eyebrow="Catalogue" title="Product variants" />
        <SkeletonCard rows={3} />
      </div>
    )
  }

  if (products.error !== undefined) {
    return (
      <div className="w-full space-y-6 sm:space-y-8">
        <AdminPageHeader eyebrow="Catalogue" title="Product variants" />
        <ErrorState
          message={toUserMessage(products.error)}
          onRetry={products.refetch}
        />
      </div>
    )
  }

  return (
    <div className="w-full space-y-6 pb-6 sm:space-y-8 sm:pb-8">
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Product variants"
        description="Pick a product, then create and edit its variants. Each variant carries its own SKU, price, options and stock row."
        action={
          <Action
            to="/admin/products/new"
            size="sm"
            variant="outline"
            className="w-full justify-center sm:w-auto"
          >
            Create a product
          </Action>
        }
      />

      <div className="w-full rounded-xl border border-line bg-paper-pure p-4 shadow-xs sm:p-6 lg:p-8">
        {/* Selected Product Context Banner */}
        {selected !== null && (
          <div className="mb-5 flex flex-col gap-3 rounded-xl border border-ink/15 bg-bone/60 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid size-12 shrink-0 place-items-center rounded-lg border border-line bg-paper-pure text-graphite">
                <Package size={20} aria-hidden />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-paper">
                    <Check size={10} strokeWidth={3} aria-hidden />
                    Selected
                  </span>
                  <AdminBadge
                    size="sm"
                    variant={
                      selected.status === 'ACTIVE'
                        ? 'success'
                        : selected.status === 'DRAFT'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {selected.status}
                  </AdminBadge>
                </div>
                <p className="mt-1 truncate text-[14px] font-bold text-ink">
                  {selected.name}
                </p>
                <p className="truncate font-mono text-[11px] text-graphite">
                  /{selected.slug}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-paper px-3 text-[12px] font-semibold text-ink transition-colors hover:border-ink sm:w-auto"
            >
              <ArrowLeft size={14} aria-hidden />
              Change product
            </button>
          </div>
        )}

        {/* Selector only visible when no product selected */}
        {selected === null && (
          <ProductSelector
            placeholder="Search products by name or slug"
            onSelect={(product) => setSelectedId(product.id)}
          />
        )}

        <div className={selected === null ? 'mt-4 sm:mt-6' : ''}>
          {selected === null ? (
            <EmptyState
              align="left"
              eyebrow="No product selected"
              title="Choose a product to manage its variants"
              description="Search the catalogue above and select a product. Its variants, options and stock appear below, ready to create, edit or delete."
              action={
                <Action
                  to="/admin/products/new"
                  size="sm"
                  variant="outline"
                  className="w-full justify-center sm:w-auto"
                >
                  Create a product first
                </Action>
              }
            />
          ) : (
            <ProductVariantsSection product={selected} />
          )}
        </div>
      </div>
    </div>
  )
}