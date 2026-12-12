import { formatMoney } from '@/lib/format'

interface CartSummaryProps {
  subtotal: number
  isSubmitting: boolean
  onCheckout: () => void
  isCartEmpty: boolean
}

export function CartSummary({
  subtotal,
  isSubmitting,
  onCheckout,
  isCartEmpty,
}: CartSummaryProps) {
  if (isCartEmpty) return null

  return (
    <div className="shrink-0 border-t border-gray-200 bg-gray-50 p-5">
      <div className="flex items-baseline justify-between mb-4">
        <span className="text-base font-medium text-gray-600">Total</span>
        <span className="text-2xl font-bold tabular-nums tracking-tight text-gray-900">
          {formatMoney(subtotal.toFixed(2), 'USD')}
        </span>
      </div>
      <button
        onClick={onCheckout}
        disabled={isSubmitting}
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
  )
}