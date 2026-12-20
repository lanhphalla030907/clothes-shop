import type { PosProduct } from '@/features/pos/types'
import { ProductCard } from './ProductCard'

interface ProductGridProps {
  products: PosProduct[]
  onSelect: (product: PosProduct) => void
  formatMoney: (amount: number | string) => string
}

export function ProductGrid({ products, onSelect, formatMoney }: ProductGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((product) => (
        <ProductCard key={product.productId} product={product} onSelect={onSelect} formatMoney={formatMoney} />
      ))}
    </div>
  )
}
