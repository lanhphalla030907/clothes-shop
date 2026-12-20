import { useCallback, useEffect, useRef, useState } from 'react'

import { ProductCatalogue } from '@/features/pos/components/catalogue'
import { VariantSelector } from '@/features/pos/components/catalogue'
import { POSCart } from '@/features/pos/components/cart'
import { ClearCartDialog } from '@/features/pos/components/checkout'
import { PaymentDialog } from '@/features/pos/components/checkout'
import { SaleSuccessDialog } from '@/features/pos/components/checkout'
import { POSHeader } from '@/features/pos/components/layout'
import { POSLayout } from '@/features/pos/components/layout'
import { POSReceipt } from '@/features/pos/components/receipt'
import { usePOSCart, usePOSCatalogue, usePOSCheckout } from '@/features/pos/hooks'
import type { PosProduct } from '@/features/pos/types'
import { useStoreCurrencyConfig } from '@/features/storeSettings/useStoreCurrency'
import { convertUsdBaseAmount, normalizeCurrencyCode } from '@/lib/currency'

export { VariantSelector }

export function POSPage() {
  // Store currency config (source of truth for rate/default behavior)
  const storeCurrency = useStoreCurrencyConfig()
  const [displayCurrency, setDisplayCurrency] = useState<'USD' | 'KHR'>('USD')
  const didInitCurrency = useRef(false)

  useEffect(() => {
    if (didInitCurrency.current) return
    const code = normalizeCurrencyCode(storeCurrency.currency, 'USD')
    if (code === 'KHR' || code === 'USD') {
      setDisplayCurrency(code)
      didInitCurrency.current = true
    }
  }, [storeCurrency.currency])

  const formatPosMoney = useCallback((usdAmount: number | string) => {
    const converted = convertUsdBaseAmount(usdAmount, displayCurrency, storeCurrency.usdToKhrRate)
    if (converted === null) {
      // safe fallback: show USD formatting rather than crashing
      const n = typeof usdAmount === 'number' ? usdAmount : Number(usdAmount)
      const safe = Number.isFinite(n) ? n : 0
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safe)
    }
    if (displayCurrency === 'KHR') {
      // whole riel, no decimals
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'KHR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(converted)
    }
    // USD with 2 decimals
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(converted)
  }, [displayCurrency, storeCurrency.usdToKhrRate])

  const rateReady = Number.isFinite(storeCurrency.usdToKhrRate) && storeCurrency.usdToKhrRate > 0

  // Catalogue
  const {
    products,
    isLoading,
    error,
    pagination,
    searchQuery,
    debouncedQuery,
    categoryId,
    setSearchQuery,
    setCategoryId,
    setPage,
    refresh: refreshCatalogue,
  } = usePOSCatalogue()

  // Cart
  const {
    cart,
    itemCount,
    subtotal,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    isCartEmpty,
  } = usePOSCart()

  // Checkout
  const {
    isSubmitting,
    lastReceipt,
    paymentOpen,
    successOpen,
    clearOpen,
    setPaymentOpen,
    setSuccessOpen,
    setClearOpen,
    handlePayment,
    handleNewSale,
    confirmClearCart,
  } = usePOSCheckout(cart, clearCart, refreshCatalogue, displayCurrency)

  // Product selection → variant selector
  const [selectedProduct, setSelectedProduct] = useState<PosProduct | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const focusSearch = useCallback(() => {
    searchInputRef.current?.focus()
  }, [])

  // Global keyboard shortcuts (single key, no modifier, outside inputs)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false
      if (target.isContentEditable) return true
      const tag = target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
      return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingTarget(event.target)) return

      const key = event.key.toLowerCase()
      if (key === 'f') {
        event.preventDefault()
        focusSearch()
      } else if (key === 'p') {
        event.preventDefault()
        if (cart.length > 0) setPaymentOpen(true)
      } else if (key === 'escape') {
        event.preventDefault()
        if (successOpen) {
          setSuccessOpen(false)
        } else if (paymentOpen) {
          setPaymentOpen(false)
        } else if (clearOpen) {
          setClearOpen(false)
        } else if (selectedProduct) {
          setSelectedProduct(null)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [cart.length, clearOpen, focusSearch, paymentOpen, selectedProduct, setClearOpen, setPaymentOpen, setSuccessOpen, successOpen])

  return (
    <POSLayout
      catalogue={
        <ProductCatalogue
          products={products}
          isLoading={isLoading}
          error={error}
          pagination={pagination}
          searchQuery={searchQuery}
          debouncedQuery={debouncedQuery}
          categoryId={categoryId}
          searchInputRef={searchInputRef}
          onSearchChange={setSearchQuery}
          onCategoryChange={setCategoryId}
          onPageChange={setPage}
          onProductSelect={setSelectedProduct}
          onRetry={refreshCatalogue}
          formatMoney={formatPosMoney}
        />
      }
      cart={
        <POSCart
          cart={cart}
          itemCount={itemCount}
          subtotal={subtotal}
          isSubmitting={isSubmitting}
          isCartEmpty={isCartEmpty}
          displayCurrency={displayCurrency}
          formatMoney={formatPosMoney}
          onQty={updateQuantity}
          onRemove={removeFromCart}
          onCheckout={() => setPaymentOpen(true)}
          onClear={() => setClearOpen(true)}
        />
      }
    >
      <POSHeader
        displayCurrency={displayCurrency}
        onCurrencyChange={setDisplayCurrency}
        rateReady={rateReady}
      />

      {/* Variant picker (modal) */}
      <VariantSelector
        isOpen={selectedProduct !== null}
        onClose={() => setSelectedProduct(null)}
        onSelect={addToCart}
        product={selectedProduct}
        formatMoney={formatPosMoney}
      />

      {/* Payment */}
      <PaymentDialog
        isOpen={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        onConfirm={handlePayment}
        usdSubtotal={subtotal}
        currency={displayCurrency}
        isSubmitting={isSubmitting}
        formatMoney={formatPosMoney}
        rateMissing={!rateReady && displayCurrency === 'KHR'}
        usdToKhrRate={storeCurrency.usdToKhrRate}
      />

      <SaleSuccessDialog
        isOpen={successOpen}
        onClose={() => setSuccessOpen(false)}
        receipt={lastReceipt}
        onPrint={() => window.print()}
        onNewSale={handleNewSale}
      />

      <ClearCartDialog
        isOpen={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={confirmClearCart}
      />

      {/* Hidden receipt — only visible during @media print */}
      <POSReceipt receipt={lastReceipt} />
    </POSLayout>
  )
}

export default POSPage
