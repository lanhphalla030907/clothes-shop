import { Minus, Plus, Trash2 } from 'lucide-react'
import type { CartItem } from '@/features/pos/types'

interface POSCartItemProps {
  item: CartItem
  onQty: (id: string, d: number) => void
  onRemove: (id: string) => void
  formatMoney: (amount: number | string) => string
}

export function POSCartItem({ item, onQty, onRemove, formatMoney }: POSCartItemProps) {
  const total = Number(item.variant.price) * item.quantity
  const max = item.quantity >= item.variant.available

  return (
    <li className="flex gap-3 py-3">
      <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
        {item.variant.productImage && (
          <img src={item.variant.productImage} alt="" className="size-full object-cover" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-1 text-sm font-semibold text-gray-900">
              {item.variant.productName}
            </p>
            {item.variant.optionLabels.length > 0 && (
              <p className="line-clamp-1 text-xs text-gray-500 mt-0.5">
                {item.variant.optionLabels.join(' · ')}
              </p>
            )}
          </div>
          <button
            onClick={() => onRemove(item.variant.variantId)}
            className="-mr-1 grid size-6 shrink-0 place-items-center rounded text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
            aria-label="Remove"
          >
            <Trash2 size={14} strokeWidth={2} />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center rounded-md border border-gray-200 bg-white shadow-sm">
            <button
              onClick={() => onQty(item.variant.variantId, -1)}
              className="grid size-7 place-items-center text-gray-500 hover:bg-gray-50 hover:text-gray-900 rounded-l-md transition-colors"
            >
              <Minus size={12} strokeWidth={2.5} />
            </button>
            <span className="w-8 text-center text-xs font-semibold tabular-nums text-gray-900">
              {item.quantity}
            </span>
            <button
              onClick={() => onQty(item.variant.variantId, 1)}
              disabled={max}
              className="grid size-7 place-items-center text-gray-500 hover:bg-gray-50 hover:text-gray-900 rounded-r-md disabled:opacity-30 transition-colors"
            >
              <Plus size={12} strokeWidth={2.5} />
            </button>
          </div>
          <span className="text-sm font-bold tabular-nums text-gray-900">
            {formatMoney(total)}
          </span>
        </div>
      </div>
    </li>
  )
}
