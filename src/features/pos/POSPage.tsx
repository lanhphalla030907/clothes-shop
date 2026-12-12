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

export { VariantSelector }

export function POSPage() {
  // Catalogue
  const {
    products,
    isLoading,
    error,
    pagination,
    searchQuery,
    debouncedQuery,
    setSearchQuery,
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
  } = usePOSCheckout(cart, clearCart, refreshCatalogue)

  // The variant selector is mounted only once a product has been chosen, so
  // its required `product` prop is always a real, API-returned product.
  const [variantSelectorProduct, setVariantSelectorProduct] = useState<PosProduct | null>(null)

  const searchInputRef = useRef<HTMLInputElement>(null)

  const openVariantSelector = useCallback((product: PosProduct) => {
    setVariantSelectorProduct(product)
  }, [])

  const handleClearCart = useCallback(() => {
    setClearOpen(true)
  }, [setClearOpen])

  const handleNewSaleComplete = useCallback(() => {
    handleNewSale()
    searchInputRef.current?.focus()
  }, [handleNewSale])

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(Math.max(1, Math.min(nextPage, pagination.totalPages)))
    },
    [pagination.totalPages, setPage],
  )

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
      if (event.key === 'Escape') {
        if (paymentOpen) setPaymentOpen(false)
        else if (successOpen) setSuccessOpen(false)
        else if (clearOpen) setClearOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [clearOpen, paymentOpen, setClearOpen, setPaymentOpen, setSuccessOpen, successOpen])

  return (
    <POSLayout
      catalogue={
        <ProductCatalogue
          products={products}
          isLoading={isLoading}
          error={error}
          pagination={pagination}
          onSearchChange={setSearchQuery}
          onPageChange={handlePageChange}
          onProductSelect={openVariantSelector}
          searchInputRef={searchInputRef}
          searchQuery={searchQuery}
          debouncedQuery={debouncedQuery}
          onRetry={refreshCatalogue}
        />
      }
      cart={
        <POSCart
          cart={cart}
          itemCount={itemCount}
          subtotal={subtotal}
          isSubmitting={isSubmitting}
          isCartEmpty={isCartEmpty}
          onQty={updateQuantity}
          onRemove={removeFromCart}
          onCheckout={() => setPaymentOpen(true)}
          onClear={handleClearCart}
        />
      }
    >
      <POSHeader />
      <POSReceipt receipt={lastReceipt} />

      {variantSelectorProduct && (
        <VariantSelector
          isOpen
          onClose={() => setVariantSelectorProduct(null)}
          onSelect={addToCart}
          product={variantSelectorProduct}
        />
      )}

      <PaymentDialog
        isOpen={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        onConfirm={handlePayment}
        totalAmount={subtotal}
        currency="USD"
        isSubmitting={isSubmitting}
      />

      <SaleSuccessDialog
        isOpen={successOpen}
        onClose={() => setSuccessOpen(false)}
        receipt={lastReceipt}
        onPrint={() => window.print()}
        onNewSale={handleNewSaleComplete}
      />

      <ClearCartDialog
        isOpen={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={confirmClearCart}
      />
    </POSLayout>
  )
}

export default POSPage
