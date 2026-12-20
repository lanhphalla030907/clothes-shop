import type { UUID } from './common'

/**
 * Stock alert read model for the admin dashboard.
 *
 * `available` is the server's derived `quantity - reservedQuantity`, and `status`
 * is derived from it: `IN_STOCK` above 10, `LOW_STOCK` from 1 to 10, and
 * `OUT_OF_STOCK` at 0 or below. Neither is stored, so the client never recomputes
 * the rule.
 */
export type StockAlertStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'

/**
 * `alerts` is the default table view: low stock and out of stock together. The
 * other three are the explicit filters.
 */
export type StockAlertFilter = 'alerts' | 'all' | 'in' | 'low' | 'out'

export interface StockAlertItem {
  variantId: UUID
  productId: UUID
  productName: string
  productImage: string | null
  sku: string
  color: string | null
  size: string | null
  quantity: number
  reservedQuantity: number
  available: number
  status: StockAlertStatus
}

export interface StockAlertSummary {
  inStock: number
  lowStock: number
  outOfStock: number
  /** Variants that have a stock row. Variants without one are not counted. */
  total: number
  /** Total physical stock units across variants with a stock row. */
  totalOnHand: number
  /** Total reserved units across variants with a stock row. */
  totalReserved: number
  /** Total available units (on hand - reserved) across variants with a stock row. */
  totalAvailable: number
  /** Known purchase value of on-hand inventory (USD base). Excludes missing-cost variants. */
  stockPurchaseValueUsd: string
  /** Potential sales value of available inventory (USD base), using current selling price. */
  potentialSalesValueUsd: string
  /** Inventory variants missing purchase cost (excluded from purchase value). */
  missingPurchaseCostCount: number
  /** On-hand units missing purchase cost. */
  missingPurchaseCostOnHandUnits: number
}

/** Pagination metadata for the stock alerts table. */
export interface StockAlertsPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface StockAlertsResponse {
  summary: StockAlertSummary
  items: StockAlertItem[]
  pagination: StockAlertsPagination
}

/** The query a client may send to the stock alerts endpoint. */
export interface StockAlertsQuery {
  page: number
  limit: number
  status?: StockAlertFilter
  search?: string
}

export type InventoryMovementType = 'IN' | 'OUT'

export type InventoryMovementReason =
  | 'RESTOCK'
  | 'SUPPLIER_RECEIPT'
  | 'RETURN_TO_STOCK'
  | 'DAMAGE'
  | 'LOSS'
  | 'MANUAL_CORRECTION'
  | 'ADJUSTMENT'
  | 'OTHER'

export const INVENTORY_MOVEMENT_REASONS: Record<InventoryMovementType, InventoryMovementReason[]> = {
  IN: ['RESTOCK', 'SUPPLIER_RECEIPT', 'RETURN_TO_STOCK', 'MANUAL_CORRECTION', 'ADJUSTMENT', 'OTHER'],
  OUT: ['DAMAGE', 'LOSS', 'MANUAL_CORRECTION', 'ADJUSTMENT', 'OTHER'],
}

export const INVENTORY_MOVEMENT_REASON_LABELS: Record<InventoryMovementReason, string> = {
  RESTOCK: 'Restock',
  SUPPLIER_RECEIPT: 'Supplier receipt',
  RETURN_TO_STOCK: 'Return to stock',
  DAMAGE: 'Damage',
  LOSS: 'Loss',
  MANUAL_CORRECTION: 'Manual correction',
  ADJUSTMENT: 'Adjustment',
  OTHER: 'Other',
}

export interface CreateInventoryMovementRequest {
  movementType: InventoryMovementType
  quantity: number
  reason: InventoryMovementReason
  note?: string
}

export interface InventoryMovementAdmin {
  id: string
  name: string
  email: string
}

export interface InventoryMovement {
  id: UUID
  inventoryId: UUID | null
  variantId: UUID | null
  productId: UUID | null
  movementType: InventoryMovementType
  quantity: number
  previousPhysicalQuantity: number
  newPhysicalQuantity: number
  previousReservedQuantity: number
  reason: InventoryMovementReason
  note: string | null
  createdByAdmin: InventoryMovementAdmin
  createdAt: string
}

export interface InventoryMovementListResponse {
  items: InventoryMovement[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface InventoryMovementResult {
  movement: InventoryMovement
  inventory: import('./catalogue').Inventory
}

export interface InventoryMovementTrendPoint {
  date: string
  inQuantity: number
  outQuantity: number
}

export interface InventoryTopMovementVariant {
  variantId: string | null
  productId: string | null
  productName: string
  sku: string
  inQuantity: number
  outQuantity: number
  totalQuantity: number
}

export interface InventoryAnalyticsResponse {
  rangeDays: number
  trend: InventoryMovementTrendPoint[]
  topVariants: InventoryTopMovementVariant[]
}

