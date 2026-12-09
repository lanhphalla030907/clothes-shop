/**
 * The inventory status thresholds used by the admin stock screens.
 *
 * This mirrors the server's derived status: more than 10 available is in stock,
 * 1–10 is low stock, and 0 or less is out of stock. Keeping the rule in one place
 * means the movement panel and the standalone inventory page cannot disagree.
 */
export function stockStatus(available: number): {
  label: string
  variant: 'success' | 'warning' | 'danger'
} {
  if (available > 10) return { label: 'In stock', variant: 'success' }
  if (available >= 1) return { label: 'Low stock', variant: 'warning' }
  return { label: 'Out of stock', variant: 'danger' }
}
