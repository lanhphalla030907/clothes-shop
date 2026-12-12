
export function stockStatus(available: number): {
  label: string
  variant: 'success' | 'warning' | 'danger'
} {
  if (available > 10) return { label: 'In stock', variant: 'success' }
  if (available >= 1) return { label: 'Low stock', variant: 'warning' }
  return { label: 'Out of stock', variant: 'danger' }
}
