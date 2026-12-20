import { Package } from 'lucide-react'
import type { PosProduct } from '@/features/pos/types'

interface ProductCardProps {
  product: PosProduct
  onSelect: (product: PosProduct) => void
  formatMoney: (amount: number | string) => string
}

export function ProductCard({ product, onSelect, formatMoney }: ProductCardProps) {
  const totalStock = product.totalAvailable
  const out = totalStock <= 0
  const low = !out && totalStock <= 5

  const priceLabel =
    product.minPrice === product.maxPrice
      ? formatMoney(product.minPrice)
      : `${formatMoney(product.minPrice)} – ${formatMoney(product.maxPrice)}`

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

        {low && (
          <span className="absolute left-2 top-2 rounded-md bg-amber-100/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800 backdrop-blur-sm">
            Low Stock
          </span>
        )}
        {out && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
            <span className="rounded-md bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-gray-900 shadow-sm ring-1 ring-gray-200">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900">
          {product.productName}
        </h3>
        
        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <p className="text-[15px] font-bold tabular-nums text-gray-900">
            {priceLabel}
          </p>
          {product.variantCount > 1 && (
            <span className="text-[11px] font-medium text-gray-500">
              {product.variantCount} options
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
