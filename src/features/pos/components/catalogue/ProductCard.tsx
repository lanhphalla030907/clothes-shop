import { Package } from 'lucide-react'
import { getProductPriceDisplay } from '@/features/pos/utils'
import type { PosProduct } from '@/features/pos/types'

interface ProductCardProps {
  product: PosProduct
  onSelect: (product: PosProduct) => void
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const totalStock = product.totalAvailable
  const out = totalStock <= 0
  const low = !out && totalStock <= 5

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      disabled={out}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white text-left transition-all hover:border-gray-400 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
    >
      <div className="relative aspect-square w-full shrink-0 bg-gray-50 overflow-hidden">
        {product.productImage ? (
          <img
            src={product.productImage}
            alt=""
            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-gray-300">
            <Package size={32} strokeWidth={1.5} />
          </div>
        )}
        <div className="absolute top-2 right-2 rounded-md bg-white/95 backdrop-blur-sm px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-700 shadow-sm ring-1 ring-gray-200">
          {product.variantCount} {product.variantCount === 1 ? 'Option' : 'Options'}
        </div>
        {low && (
          <span className="absolute top-2 left-2 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {product.totalAvailable} left
          </span>
        )}
        {out && (
          <span className="absolute top-2 left-2 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
            Out of stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-1 text-sm font-semibold text-gray-900">
          {product.productName}
        </h3>
        <p className="truncate text-[11px] text-gray-500">
          {product.variantCount} variant{product.variantCount !== 1 ? 's' : ''}
        </p>
        <div className="mt-auto pt-3 flex items-center justify-between border-t border-gray-100">
          <span className="text-sm font-bold tabular-nums text-gray-900">
            {getProductPriceDisplay(product)}
          </span>
          <span className="text-xs font-medium text-gray-400 group-hover:text-gray-900 transition-colors flex items-center">
            Select
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-0.5">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </span>
        </div>
      </div>
    </button>
  )
}