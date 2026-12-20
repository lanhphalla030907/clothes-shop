import type { CartItem } from '@/features/pos/types'
import { POSCartItem } from './POSCartItem'

interface POSCartProps {
  cart: CartItem[]
  itemCount: number
  subtotal: number
  isSubmitting: boolean
  isCartEmpty: boolean
  displayCurrency: 'USD' | 'KHR'
  formatMoney: (amount: number | string) => string
  onQty: (id: string, d: number) => void
  onRemove: (id: string) => void
  onCheckout: () => void
  onClear: () => void
}

export function POSCart({
  cart,
  itemCount,
  subtotal,
  isSubmitting,
  isCartEmpty,
  displayCurrency,
  formatMoney,
  onQty,
  onRemove,
  onCheckout,
  onClear,
}: POSCartProps) {
  return (
    <aside className="hidden lg:flex w-[380px] shrink-0 flex-col border-l border-gray-200 bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 px-5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-bold text-gray-900">Current Sale</h2>
          {cart.length > 0 && (
            <span className="text-sm font-medium tabular-nums text-gray-500">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
          )}
        </div>
        {cart.length > 0 && (
          <button onClick={onClear} className="text-sm font-medium text-red-600 hover:text-red-700">
            Clear
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        {isCartEmpty ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-200">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
              <line x1="7" y1="7" x2="7.01" y2="7" />
            </svg>
            <p className="text-sm font-medium text-gray-500">Cart is empty</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {cart.map((item) => (
              <POSCartItem
                key={item.variant.variantId}
                item={item}
                onQty={onQty}
                onRemove={onRemove}
                formatMoney={formatMoney}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="shrink-0 border-t border-gray-200 bg-gray-50 p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <div>
            <span className="text-base font-medium text-gray-600">Total</span>
            <p className="mt-0.5 text-[11px] text-gray-400">Prices shown in {displayCurrency}</p>
          </div>
          <span className="text-2xl font-bold tabular-nums tracking-tight text-gray-900">
            {formatMoney(subtotal)}
          </span>
        </div>
        <button
          onClick={onCheckout}
          disabled={isSubmitting || isCartEmpty}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gray-900 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-gray-800 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              Processing...
            </>
          ) : (
            'Checkout'
          )}
        </button>
      </div>
    </aside>
  )
}
