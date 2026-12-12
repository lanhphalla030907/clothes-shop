import { X, Check, Package, Minus, Plus } from 'lucide-react'
import { useState, useMemo } from 'react'
import { formatMoney } from '@/lib/format'
import type { PosProduct, PosVariantItem } from '@/features/pos/types'

interface VariantSelectorProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (variant: PosVariantItem, quantity?: number) => void
  product: PosProduct
}

interface SelectionState {
  productId: string
  optionValues: Record<string, string>
  quantity: number
}

const EMPTY_OPTIONS: Record<string, string> = {}

export function VariantSelector({ isOpen, onClose, onSelect, product }: VariantSelectorProps) {
  const [selection, setSelection] = useState<SelectionState>(() => ({
    productId: product.productId,
    optionValues: {},
    quantity: 1,
  }))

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

  const allOptionsSelected = useMemo(
    () => product.optionNames.every((optionName) => selectedOptionValues[optionName] !== undefined),
    [product.optionNames, selectedOptionValues],
  )

  // Check if a variant matches the currently selected option values
  const matchesSelection = useMemo(
    () =>
      (variant: PosVariantItem): boolean => {
        for (const [optionName, selectedValue] of Object.entries(selectedOptionValues)) {
          const variantOption = variant.options.find((option) => option.optionName === optionName)
          if (!variantOption || variantOption.optionValue !== selectedValue) {
            return false
          }
        }
        return true
      },
    [selectedOptionValues],
  )

  // Find variants that match current selection
  const matchingVariants = useMemo(
    () => product.variants.filter(matchesSelection),
    [product.variants, matchesSelection],
  )

  const exactMatch = useMemo(() => {
    if (product.variants.length === 0) return undefined
    if (product.variants.length === 1) return product.variants[0]
    if (product.optionNames.length === 0) return undefined
    if (!allOptionsSelected) return undefined
    return matchingVariants[0]
  }, [allOptionsSelected, matchingVariants, product.optionNames.length, product.variants])

  const handleAddToCart = () => {
    if (exactMatch) {
      onSelect(exactMatch, quantity)
      onClose()
    }
  }

  if (!isOpen) return null

  const hasVariants = product.variants.length > 0

  const addLabel = !hasVariants
    ? 'Add to sale'
    : exactMatch
      ? exactMatch.available > 0
        ? `Add to sale · ${formatMoney(exactMatch.price, 'USD')}`
        : 'Out of stock'
      : product.optionNames.length === 0
        ? `Add to sale · ${formatMoney(product.minPrice, 'USD')}`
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
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const parent = e.currentTarget.parentElement;
                    if (parent) {
                      parent.classList.add('flex', 'items-center', 'justify-center', 'text-gray-400');
                      parent.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>';
                    }
                  }}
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
                  ? formatMoney(product.minPrice, 'USD')
                  : `${formatMoney(product.minPrice, 'USD')} – ${formatMoney(product.maxPrice, 'USD')}`}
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
                        {formatMoney(variant.price, 'USD')}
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

          {/* Quantity Selector (Only if exact match found and in stock) */}
          {exactMatch && exactMatch.available > 0 && (
            <div className="mb-6 flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
              <span className="text-sm font-medium text-gray-700">Quantity</span>
              <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50">
                <button
                  type="button"
                  onClick={() => changeQuantity(-1, exactMatch.available)}
                  disabled={quantity === 1}
                  className="grid size-9 place-items-center text-gray-500 hover:bg-gray-200 hover:text-gray-900 disabled:opacity-30 rounded-l-lg transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} strokeWidth={2.5} />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums text-gray-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => changeQuantity(1, exactMatch.available)}
                  disabled={quantity >= exactMatch.available}
                  className="grid size-9 place-items-center text-gray-500 hover:bg-gray-200 hover:text-gray-900 disabled:opacity-30 rounded-r-lg transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus size={16} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          )}

          {/* Action button */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!exactMatch || (exactMatch && exactMatch.available <= 0)}
            className="w-full h-12 rounded-xl bg-gray-900 text-base font-semibold text-white shadow-sm transition-colors hover:bg-gray-800 disabled:opacity-50"
          >
            {addLabel}
          </button>
        </div>
      </div>
    </div>
  )
}