import { useEffect, useState } from 'react'
import { ChevronUp, ShoppingBag, X } from 'lucide-react'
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

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true
    }
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const mql = window.matchMedia(DESKTOP_MEDIA_QUERY)
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches)
    setIsDesktop(mql.matches)
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    }
    mql.addListener(onChange)
    return () => mql.removeListener(onChange)
  }, [])

  return isDesktop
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
  const isDesktop = useIsDesktop()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Close mobile sheet if resized up to desktop
  useEffect(() => {
    if (isDesktop && mobileOpen) {
      setMobileOpen(false)
    }
  }, [isDesktop, mobileOpen])

  // Allow Escape to close the mobile cart sheet
  useEffect(() => {
    if (!mobileOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen])

  const handleCheckout = () => {
    setMobileOpen(false)
    onCheckout()
  }

  const cartItemsContent = isCartEmpty ? (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center">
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
  )

  const checkoutButtonContent = isSubmitting ? (
    <>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin">
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
      Processing...
    </>
  ) : (
    'Checkout'
  )

  if (isDesktop) {
    return (
      <aside className="flex w-[380px] shrink-0 flex-col border-l border-gray-200 bg-white">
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
          {cartItemsContent}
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
            {checkoutButtonContent}
          </button>
        </div>
      </aside>
    )
  }

  return (
    <>
      {/* Mobile / tablet persistent bottom checkout bar */}
      <div
        className={`shrink-0 border-t border-gray-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] ${
          mobileOpen ? 'invisible' : ''
        }`}
        aria-hidden={mobileOpen}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={`View cart (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
            aria-expanded={mobileOpen}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-1 py-1 text-left transition-colors hover:bg-gray-50 active:bg-gray-100"
          >
            <div className="relative grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-gray-50 text-gray-800">
              <ShoppingBag size={18} strokeWidth={2} />
              {itemCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid min-w-5 h-5 place-items-center rounded-full bg-gray-900 px-1 text-[10px] font-bold tabular-nums text-white">
                  {itemCount}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-xs font-medium text-gray-500">
                <span>{itemCount === 0 ? 'Cart empty' : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}</span>
                <ChevronUp size={14} className="shrink-0 text-gray-400" />
              </div>
              <p className="truncate text-base font-bold tabular-nums leading-tight text-gray-900">
                {formatMoney(subtotal)}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleCheckout}
            disabled={isSubmitting || isCartEmpty}
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gray-800 disabled:opacity-50"
          >
            {checkoutButtonContent}
          </button>
        </div>
      </div>

      {/* Mobile / tablet cart drawer (bottom sheet) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Current Sale">
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex max-h-[85svh] w-full flex-col rounded-t-2xl bg-white shadow-2xl pb-[env(safe-area-inset-bottom)]">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 px-5">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-bold text-gray-900">Current Sale</h2>
                {cart.length > 0 && (
                  <span className="text-sm font-medium tabular-nums text-gray-500">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={onClear}
                    className="text-sm font-medium text-red-600 hover:text-red-700"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close cart"
                  className="grid size-8 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5">
              {cartItemsContent}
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
                type="button"
                onClick={handleCheckout}
                disabled={isSubmitting || isCartEmpty}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gray-900 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-gray-800 disabled:opacity-50"
              >
                {checkoutButtonContent}
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
