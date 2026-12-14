import type { PosPaymentMethod, PosVariantItem, PosProduct } from '../types'

/** Human-readable label for a stored POS payment method. */
export function posPaymentMethodLabel(method: PosPaymentMethod): string {
  switch (method) {
    case 'CASH':
      return 'Cash'
    case 'CARD_TERMINAL':
      return 'Card terminal'
    case 'QR_CODE':
      return 'QR Code - ABA'
  }
}

/** Internal representation during grouping (uses Sets for deduplication). */
interface InternalPosProduct {
  productId: string
  productName: string
  productSlug: string
  productImage: string | null
  productStatus: string
  productIsActive: boolean
  variants: PosVariantItem[]
  minPrice: string
  maxPrice: string
  variantCount: number
  totalAvailable: number
  optionNames: Set<string>
  optionValues: Record<string, Set<string>>
}

/**
 * Groups POS variants by product ID and creates aggregated product data.
 *
 * The backend API returns variant-level records. This function groups them
 * by productId and computes aggregated values for the product-level view.
 */
export function groupVariantsByProduct(variants: PosVariantItem[]): InternalPosProduct[] {
  const productMap = new Map<string, InternalPosProduct>()

  for (const variant of variants) {
    const existing = productMap.get(variant.productId)

    // Determine option names and values for this variant
    const optionNames = new Set(variant.options.map((o) => o.optionName))
    const optionValues: Record<string, Set<string>> = {}
    for (const option of variant.options) {
      if (!optionValues[option.optionName]) {
        optionValues[option.optionName] = new Set()
      }
      optionValues[option.optionName].add(option.optionValue)
    }

    if (existing) {
      // Update existing product
      existing.variants.push(variant)
      existing.variantCount += 1
      existing.totalAvailable += variant.available

      // Update price range
      const price = Number(variant.price)
      if (price < Number(existing.minPrice)) existing.minPrice = variant.price
      if (price > Number(existing.maxPrice)) existing.maxPrice = variant.price

      // Merge option names and values
      for (const name of optionNames) {
        existing.optionNames.add(name)
      }
      for (const [name, values] of Object.entries(optionValues)) {
        if (!existing.optionValues[name]) existing.optionValues[name] = new Set()
        for (const value of values) {
          existing.optionValues[name].add(value)
        }
      }
    } else {
      // Create new product
      const optionNamesSet = new Set(variant.options.map((o) => o.optionName))
      const optionValuesMap: Record<string, Set<string>> = {}
      for (const option of variant.options) {
        if (!optionValuesMap[option.optionName]) {
          optionValuesMap[option.optionName] = new Set()
        }
        optionValuesMap[option.optionName].add(option.optionValue)
      }

      const product: InternalPosProduct = {
        productId: variant.productId,
        productName: variant.productName,
        productSlug: variant.productSlug,
        productImage: variant.productImage,
        productStatus: variant.productStatus,
        productIsActive: variant.productIsActive,
        variants: [variant],
        minPrice: variant.price,
        maxPrice: variant.price,
        variantCount: 1,
        totalAvailable: variant.available,
        optionNames: optionNamesSet,
        optionValues: optionValuesMap,
      }
      productMap.set(variant.productId, product)
    }
  }

  // Convert to array and sort by product name
  return Array.from(productMap.values()).sort((a, b) =>
    a.productName.localeCompare(b.productName),
  )
}

/**
 * Converts the internal representation to the public PosProduct type
 * by converting Sets to sorted Arrays.
 */
function toPosProduct(internal: InternalPosProduct): PosProduct {
  return {
    productId: internal.productId,
    productName: internal.productName,
    productSlug: internal.productSlug,
    productImage: internal.productImage,
    productStatus: internal.productStatus,
    productIsActive: internal.productIsActive,
    variants: internal.variants,
    minPrice: internal.minPrice,
    maxPrice: internal.maxPrice,
    variantCount: internal.variantCount,
    totalAvailable: internal.totalAvailable,
    optionNames: Array.from(internal.optionNames).sort(),
    optionValues: Object.fromEntries(
      Object.entries(internal.optionValues).map(([k, v]) => [k, Array.from(v).sort()]),
    ),
  }
}

/**
 * Complete grouping pipeline: group variants and finalize for display.
 */
export function groupAndFinalizeVariants(variants: PosVariantItem[]): PosProduct[] {
  const grouped = groupVariantsByProduct(variants)
  return grouped.map(toPosProduct)
}

/**
 * Gets a display price string for a product.
 * Shows single price if min/max are the same, otherwise shows range.
 */
export function getProductPriceDisplay(product: PosProduct): string {
  if (product.minPrice === product.maxPrice) {
    return product.minPrice
  }
  return `${product.minPrice} – ${product.maxPrice}`
}