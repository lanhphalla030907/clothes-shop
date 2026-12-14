import { useCallback, useState } from 'react'
import { CalendarDays, Landmark } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { CollectedRevenueFilters } from '@/features/finance/components/CollectedRevenueFilters'
import { CollectedRevenueSection } from '@/features/finance/components/CollectedRevenueSection'
import { useFinanceFilters } from '@/features/finance/hooks/useFinanceFilters'
import {
  PHNOM_PENH_TIME_ZONE,
  formatFinanceRange,
  isFinanceGranularity,
} from '@/features/finance/utils'
import type { FinanceTrendGranularity } from '@/types/api'
export default function CollectedRevenuePage() {
  const { params, setParams, filters, applyFilters, resetFilters } =
    useFinanceFilters()

  const [knownCurrencies, setKnownCurrencies] = useState<readonly string[]>([])

  const registerCurrencies = useCallback(
    (currencies: readonly string[]) => {
      setKnownCurrencies((current) => {
        const next = new Set(current)
        for (const currency of currencies) {
          if (currency) next.add(currency.toUpperCase())
        }
        if (filters.currency) next.add(filters.currency)
        const sorted = Array.from(next).sort()
        return sorted.length === current.length &&
          sorted.every((currency, index) => currency === current[index])
          ? current
          : sorted
      })
    },
    [filters.currency],
  )

  const rawGranularity = params.get('granularity')
  const granularity: FinanceTrendGranularity = isFinanceGranularity(
    rawGranularity,
  )
    ? (rawGranularity as FinanceTrendGranularity)
    : 'day'

  const changeGranularity = (next: FinanceTrendGranularity) => {
    const updated = new URLSearchParams(params)
    if (next === 'day') updated.delete('granularity')
    else updated.set('granularity', next)
    setParams(updated, { replace: true })
  }

  const rangeLabel =
    filters.from !== undefined && filters.to !== undefined
      ? formatFinanceRange({ from: filters.from, to: filters.to })
      : 'Server default window'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Finance"
        title="Collected Revenue"
        description="Actual money collected by the online shop and the physical store POS, reconciled into one reporting workspace. Every figure is dated by the cash event and separated by currency."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-paper px-3 text-[12px] shadow-xs">
              <CalendarDays
                size={14}
                strokeWidth={1.8}
                aria-hidden
                className="text-graphite"
              />
              <span className="font-medium text-ink">{rangeLabel}</span>
            </span>
            <span className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-bone px-3 text-[12px] font-medium text-graphite">
              <Landmark size={14} strokeWidth={1.8} aria-hidden />
              Cash event · {PHNOM_PENH_TIME_ZONE}
            </span>
          </div>
        }
      />

      <CollectedRevenueFilters
        filters={filters}
        currencyOptions={knownCurrencies}
        granularity={granularity}
        onApply={applyFilters}
        onReset={resetFilters}
        onGranularityChange={changeGranularity}
      />

      <CollectedRevenueSection
        filters={filters}
        params={params}
        onCurrencies={registerCurrencies}
      />
    </div>
  )
}
