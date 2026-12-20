import { X, Check, Package, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import type { PosProduct, PosVariantItem } from '@/features/pos/types'

interface VariantSelectorProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (variant: PosVariantItem, quantity?: number) => void
  product: PosProduct | null
  formatMoney: (amount: number | string) => string
}

interface SelectionState {
  productId: string
  optionValues: Record<string, string>
  quantity: number
}

const EMPTY_OPTIONS: Record<string, string> = {}

export function VariantSelector({ isOpen, onClose, onSelect, product, formatMoney }: VariantSelectorProps) {
  const [selection, setSelection] = useState<SelectionState>(() => ({
    productId: product?.productId ?? '',
    optionValues: {},
    quantity: 1,
  }))

  if (!isOpen || !product) return null

  // A product switch must not carry the previous product's option picks or
  // quantity over. The selection is keyed by product id, so rendering a new
  // product falls back to a clean slate without an effect-driven reset.
  const isCurrentProduct = selection.productId === product.productId
  const selectedOptionValues = isCurrentProduct ? selection.optionValues : EMPTY_OPTIONS
  const quantity = isCurrentProduct ? selection.quantity : 1

  const chooseOption = (optionName: string, value: string) => {
    setSelection((previous) => {
      const base: SelectionState =
        previous.productId === product.productId
          ? previous
          : { productId: product.productId, optionValues: {}, quantity: 1 }
      return {
        ...base,
        optionValues: { ...base.optionValues, [optionName]: value },
      }
    })
  }

  const changeQuantity = (delta: number, max: number) => {
    setSelection((previous) => {
      const base: SelectionState =
        previous.productId === product.productId
          ? previous
          : { productId: product.productId, optionValues: {}, quantity: 1 }
      return {
        ...base,
        quantity: Math.min(max, Math.max(1, base.quantity + delta)),
      }
    })
  }

  const allOptionsSelected = product.optionNames.every((optionName) => selectedOptionValues[optionName] !== undefined)

  // Check if a variant matches the currently selected option values
  const matchesSelection = (variant: PosVariantItem): boolean => {
    for (const [optionName, selectedValue] of Object.entries(selectedOptionValues)) {
      const variantOption = variant.options.find((option) => option.optionName === optionName)
      if (!variantOption || variantOption.optionValue !== selectedValue) {
        return false
      }
    }
    return true
  }

  // Find variants that match current selection
  const matchingVariants = product.variants.filter(matchesSelection)

  const exactMatch = (() => {
    if (product.variants.length === 0) return undefined
    if (product.variants.length === 1) return product.variants[0]
    if (product.optionNames.length === 0) return undefined
    if (!allOptionsSelected) return undefined
    return matchingVariants[0]
  })()

  const handleAddToCart = () => {
    if (exactMatch) {
      onSelect(exactMatch, quantity)
      onClose()
    }
  }

  const hasVariants = product.variants.length > 0

  const addLabel = !hasVariants
    ? 'Add to sale'
    : exactMatch
      ? exactMatch.available > 0
        ? `Add to sale · ${formatMoney(exactMatch.price)}`
        : 'Out of stock'
      : product.optionNames.length === 0
        ? `Add to sale · ${formatMoney(product.minPrice)}`
        : 'Select all options to add'

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 animate-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <h2 className="text-lg font-bold text-gray-900 line-clamp-1">
            Select {product.productName}
          </h2>
          <button
            onClick={onClose}
            className="-mr-2 grid size-8 place-items-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-900 transition-colors"
            aria-label="Close"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="px-6 py-6">
          {/* Product Header Info */}
          <div className="mb-6 flex gap-4">
            <div className="size-24 shrink-0 overflow-hidden rounded-xl bg-gray-100 border border-gray-200">
              {product.productImage && product.productImage.trim() !== '' ? (
                <img
                  src={product.productImage}
                  alt={product.productName}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-gray-400">
                  <Package size={24} strokeWidth={1.5} />
                </div>
              )}
            </div>
            <div className="flex flex-col justify-center">
              <h3 className="text-base font-bold text-gray-900">{product.productName}</h3>
              <p className="text-base font-semibold tabular-nums text-gray-900 mt-1">
                {product.minPrice === product.maxPrice
                  ? formatMoney(product.minPrice)
                  : `${formatMoney(product.minPrice)} – ${formatMoney(product.maxPrice)}`}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {product.variantCount} variant{product.variantCount !== 1 ? 's' : ''} ·{' '}
                {product.totalAvailable} total in stock
              </p>
            </div>
          </div>

          {!hasVariants ? (
            <div className="mb-6 text-center py-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-500">
                No sellable variants are available for this product.
              </p>
            </div>
          ) : product.optionNames.length > 0 ? (
            <div className="mb-6 space-y-5">
              {product.optionNames.map((optionName) => (
                <div key={optionName}>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                    {optionName}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.optionValues[optionName]?.map((value) => {
                      const isSelected = selectedOptionValues[optionName] === value
                      const isCompatibleValue = product.variants.some((variant) => {
                        const testSelection = { ...selectedOptionValues, [optionName]: value }
                        for (const [name, selectedValue] of Object.entries(testSelection)) {
                          const option = variant.options.find(
                            (candidate) => candidate.optionName === name,
                          )
                          if (!option || option.optionValue !== selectedValue) return false
                        }
                        return true
                      })
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => isCompatibleValue && chooseOption(optionName, value)}
                          disabled={!isCompatibleValue}
                          className={`flex items-center gap-1.5 h-10 px-4 rounded-lg border text-sm font-medium transition-all ${
                            isSelected
                              ? 'border-gray-900 bg-gray-900 text-white shadow-sm'
                              : !isCompatibleValue
                                ? 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed line-through'
                                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-900 hover:text-gray-900'
                          }`}
                        >
                          {value}
                          {isSelected && (
                            <Check size={14} strokeWidth={2.5} className="text-white" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mb-6 text-center py-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-500">No options to select.</p>
            </div>
          )}

          {/* Matching variants List */}
          {matchingVariants.length > 0 && (
            <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Matching variants:</p>
              <ul className="divide-y divide-gray-200 max-h-32 overflow-y-auto pr-2">
                {matchingVariants.map((variant) => (
                  <li key={variant.variantId} className="py-2.5 flex items-center justify-between">
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-mono text-gray-600">{variant.sku}</span>
                      <span className="text-xs text-gray-400 truncate">
                        {variant.optionLabels.join(' · ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-right">
                      <span className="text-sm font-semibold tabular-nums text-gray-900">
                        {formatMoney(variant.price)}
                      </span>
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          variant.available > 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {variant.available > 0 ? `${variant.available} in stock` : 'Out of stock'}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quantity Selector */}
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-100">
            <label className="text-sm font-semibold text-gray-900">Quantity</label>
            <div className="flex items-center rounded-lg border border-gray-200 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => changeQuantity(-1, exactMatch?.available ?? 99)}
                disabled={quantity <= 1}
                className="grid size-10 place-items-center text-gray-500 hover:bg-gray-50 hover:text-gray-900 rounded-l-lg disabled:opacity-30 transition-colors"
              >
                <Minus size={16} strokeWidth={2} />
              </button>
              <span className="w-12 text-center text-sm font-semibold tabular-nums text-gray-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => changeQuantity(1, exactMatch?.available ?? 99)}
                disabled={quantity >= (exactMatch?.available ?? 99)}
                className="grid size-10 place-items-center text-gray-500 hover:bg-gray-50 hover:text-gray-900 rounded-r-lg disabled:opacity-30 transition-colors"
              >
                <Plus size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-12 flex-1 rounded-xl border border-gray-300 bg-white text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!exactMatch || exactMatch.available <= 0}
            className="h-12 flex-[2] rounded-xl bg-gray-900 text-sm font-semibold text-white shadow-sm hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {addLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
