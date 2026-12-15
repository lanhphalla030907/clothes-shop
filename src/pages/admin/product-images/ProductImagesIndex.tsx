import { useState } from 'react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { EmptyState, ErrorState } from '@/components/account/States'
import { SkeletonCard } from '@/components/account/Skeleton'
import { Action } from '@/components/ui/Action'
import { ProductSelector } from '@/features/adminProducts/components/ProductSelector'
import { ProductImagesSection } from '@/features/adminProducts/components/ProductImagesSection'
import { useAdminProducts } from '@/features/adminProducts/useAdminProducts'
import { toUserMessage } from '@/lib/api/errors'

export default function ProductImagesIndex() {
  const products = useAdminProducts({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const list = products.data ?? []
  const selected = list.find((product) => product.id === selectedId) ?? null

  if (products.isLoading) {
    return (
      <div className="w-full max-w-5xl space-y-6 overflow-x-hidden sm:space-y-8">
        <AdminPageHeader eyebrow="Catalogue" title="Product images" />
        <SkeletonCard rows={3} />
      </div>
    )
  }

  if (products.error !== undefined) {
    return (
      <div className="w-full max-w-5xl space-y-6 overflow-x-hidden sm:space-y-8">
        <AdminPageHeader eyebrow="Catalogue" title="Product images" />
        <ErrorState
          message={toUserMessage(products.error)}
          onRetry={products.refetch}
        />
      </div>
    )
  }

  return (
    <div className="w-full max-w-full space-y-6 overflow-x-hidden pb-6 sm:max-w-5xl sm:space-y-8 sm:pb-8">
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Product images"
        description="Pick a product, then upload, edit or delete its gallery images. The primary image is the one shown first on the product page."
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

      <div className="w-full min-w-0 rounded-xl border border-line bg-paper-pure p-3.5 shadow-xs sm:p-6 lg:p-8">
        <ProductSelector
          placeholder="Search products by name or slug"
          onSelect={(product) => setSelectedId(product.id)}
        />

        <div className="mt-4 sm:mt-6">
          {selected === null ? (
            <EmptyState
              align="left"
              eyebrow="No product selected"
              title="Choose a product to manage its images"
              description="Search the catalogue above and select a product. Its images appear below, ready to upload, edit or delete."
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
            <ProductImagesSection product={selected} />
          )}
        </div>
      </div>
    </div>
  )
}