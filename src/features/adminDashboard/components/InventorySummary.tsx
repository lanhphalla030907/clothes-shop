import type { StockAlertSummary } from '@/types/api'
import { Boxes, PackageCheck, PackageMinus, PackageX } from 'lucide-react'
import { AdminStatCard } from '@/components/admin/AdminStatCard'

/**
 * Inventory summary cards used on Product Overview.
 *
 * Low/Out stock cards remain here (Product Overview) even though the Inventory
 * Dashboard KPI area uses financial valuation cards instead.
 */

const SUMMARY_CARDS: Array<{
  key: keyof StockAlertSummary
  label: string
  hint: string
  icon: typeof PackageCheck
  status?: 'success' | 'warning' | 'danger'
}> = [
  {
    key: 'total',
    label: 'Total variants',
    hint: 'With an inventory row',
    icon: Boxes,
  },
  {
    key: 'inStock',
    label: 'In stock',
    hint: 'More than 10 available',
    icon: PackageCheck,
    status: 'success',
  },
  {
    key: 'lowStock',
    label: 'Low stock',
    hint: '1 to 10 available',
    icon: PackageMinus,
    status: 'warning',
  },
  {
    key: 'outOfStock',
    label: 'Out of stock',
    hint: '0 or less available',
    icon: PackageX,
    status: 'danger',
  },
]

type InventorySummaryProps = {
  summary: StockAlertSummary | undefined
  loading?: boolean
  /** Include the count of variants that have an inventory row. */
  showTotal?: boolean
  className?: string
}

export function InventorySummary({
  summary,
  loading = false,
  showTotal = false,
  className = '',
}: InventorySummaryProps) {
  const ready = summary !== undefined && !loading
  const cards = showTotal
    ? SUMMARY_CARDS
    : SUMMARY_CARDS.filter((card) => card.key !== 'total')

  return (
    <div
      className={`grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 ${className}`}
    >
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.key}
            role="group"
            aria-label={
              card.key === 'total' ? card.label : `${card.label} variants`
            }
          >
            <AdminStatCard
              key={card.key}
              label={card.label}
              value={ready ? summary[card.key] : undefined}
              loading={!ready}
              hint={card.hint}
              icon={Icon}
              emphasis={
                card.status !== undefined &&
                card.status !== 'success' &&
                ready &&
                (summary[card.key] as number) > 0
              }
            />
          </div>
        )
      })}
    </div>
  )
}
