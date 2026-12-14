import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CalendarDays,
  Coins,
  LineChart,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { FormError, SelectField, TextField } from '@/components/account/Field'
import type { FinanceTrendGranularity } from '@/types/api'
import type { AppliedFinanceFilters } from '../hooks/useFinanceFilters'
import {
  FINANCE_GRANULARITY_OPTIONS,
  PHNOM_PENH_TIME_ZONE,
  collectedRangePresets,
  formatFinanceRange,
  granularityLabel,
  validateFinanceDateRange,
} from '../utils'
import { FilterChip } from './FinanceFilters'

type Draft = {
  from: string
  to: string
  currency: string
}

const draftsFrom = (filters: AppliedFinanceFilters): Draft => ({
  from: filters.from ?? '',
  to: filters.to ?? '',
  currency: filters.currency ?? '',
})

type CollectedRevenueFiltersProps = {
  filters: AppliedFinanceFilters
  currencyOptions: readonly string[]
  granularity: FinanceTrendGranularity
  onApply: (filters: AppliedFinanceFilters) => void
  onReset: () => void
  onGranularityChange: (granularity: FinanceTrendGranularity) => void
}

/**
 * Reporting controls for the dedicated collected-revenue page.
 *
 * Collected revenue is measured by the cash event, so this filter deliberately
 * has no delivered/booked basis control. Dates are calendar labels in
 * `Asia/Phnom_Penh`; the server resolves the actual boundaries. Quick ranges and
 * the custom form write the same `from`/`to` parameters, so every panel refetches
 * from one shared window.
 */
export function CollectedRevenueFilters({
  filters,
  currencyOptions,
  granularity,
  onApply,
  onReset,
  onGranularityChange,
}: CollectedRevenueFiltersProps) {
  const [draft, setDraft] = useState<Draft>(() => draftsFrom(filters))
  const [error, setError] = useState<string>()

  useEffect(() => {
    const next = draftsFrom(filters)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Sync with URL filters; functional update prevents cascading renders
    setDraft((current) => {
      if (
        current.from === next.from &&
        current.to === next.to &&
        current.currency === next.currency
      ) {
        return current
      }
      return next
    })
    setError(undefined)
  }, [filters])

  const presets = useMemo(() => collectedRangePresets(), [])
  const activePreset = presets.find(
    (preset) => filters.from === preset.from && filters.to === preset.to,
  )?.value

  const currencies = Array.from(
    new Set(
      [...currencyOptions, filters.currency].filter(
        (value): value is string => typeof value === 'string' && value !== '',
      ),
    ),
  ).sort()

  const applyPreset = (preset: (typeof presets)[number]) => {
    onApply({
      from: preset.from,
      to: preset.to,
      currency: filters.currency,
      basis: filters.basis,
    })
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validationError = validateFinanceDateRange(draft.from, draft.to)
    if (validationError) {
      setError(validationError)
      return
    }

    setError(undefined)
    onApply({
      from: draft.from === '' ? undefined : draft.from,
      to: draft.to === '' ? undefined : draft.to,
      currency: draft.currency === '' ? undefined : draft.currency,
      basis: filters.basis,
    })
  }

  const reset = () => {
    setDraft(draftsFrom({ basis: 'delivered' }))
    setError(undefined)
    onReset()
  }

  const rangeLabel =
    filters.from !== undefined && filters.to !== undefined
      ? formatFinanceRange({ from: filters.from, to: filters.to })
      : 'Server default window'

  return (
    <section
      className="filter-bar overflow-hidden"
      aria-label="Collected revenue filters"
    >
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="eyebrow flex items-center gap-1.5 text-graphite">
            <SlidersHorizontal size={12} strokeWidth={1.8} aria-hidden />
            Reporting window
          </p>
          <h2 className="mt-1 text-[16px] font-semibold text-ink">
            Collected revenue filters
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-graphite">
            Dates are calendar labels in {PHNOM_PENH_TIME_ZONE}. Cash is counted
            by when it moved, so there is no delivered or booked basis.
          </p>
        </div>
        <p className="text-[12px] text-graphite sm:text-right" aria-live="polite">
          <span className="font-medium text-ink">{rangeLabel}</span>
          <span className="mt-0.5 block">
            {granularityLabel(granularity)} trend · {PHNOM_PENH_TIME_ZONE}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-bone/40 px-5 py-3 sm:px-6">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-graphite">
          Quick range
        </span>
        {presets.map((preset) => {
          const active = activePreset === preset.value
          return (
            <button
              key={preset.value}
              type="button"
              aria-pressed={active}
              onClick={() => applyPreset(preset)}
              className={`min-h-8 rounded-full border px-3 text-[11.5px] font-medium transition-colors ${
                active
                  ? 'border-ink bg-ink text-paper shadow-xs'
                  : 'border-line bg-paper-pure text-graphite hover:border-ink hover:text-ink'
              }`}
            >
              {preset.label}
            </button>
          )
        })}
        <span className="text-[11px] text-ash">
          Or choose a custom range below.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3 sm:px-6">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-graphite">
          Active
        </span>
        <FilterChip icon={CalendarDays}>{rangeLabel}</FilterChip>
        <FilterChip icon={Coins}>
          {filters.currency ?? 'All currencies'}
        </FilterChip>
        <FilterChip icon={LineChart}>
          {granularityLabel(granularity)} trend
        </FilterChip>
      </div>

      <form onSubmit={submit} className="space-y-5 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <TextField
            type="date"
            name="collected-from"
            label="Start date"
            value={draft.from}
            onChange={(event) =>
              setDraft((current) => ({ ...current, from: event.target.value }))
            }
            hint="Leave blank for the server's default window"
          />
          <TextField
            type="date"
            name="collected-to"
            label="End date"
            value={draft.to}
            onChange={(event) =>
              setDraft((current) => ({ ...current, to: event.target.value }))
            }
            hint="Inclusive, in the reporting timezone"
          />
          <SelectField
            name="collected-currency"
            label="Currency"
            value={draft.currency}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                currency: event.target.value,
              }))
            }
            hint="Currencies are never combined"
          >
            <option value="">All currencies</option>
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </SelectField>
        </div>

        <div>
          <p className="text-[12px] font-medium text-ink">Trend granularity</p>
          <div
            className="mt-2 flex flex-wrap gap-1.5"
            role="group"
            aria-label="Collected revenue trend granularity"
          >
            {FINANCE_GRANULARITY_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={granularity === option.value}
                onClick={() => onGranularityChange(option.value)}
                className={`min-h-9 rounded-lg border px-3.5 text-[12px] font-medium transition-colors ${
                  granularity === option.value
                    ? 'border-ink bg-ink text-paper shadow-xs'
                    : 'border-line bg-paper-pure text-ink hover:border-ink'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {error !== undefined && <FormError message={error} />}

        <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
          <Action type="submit" size="sm">
            Apply filters
          </Action>
          <Action type="button" variant="ghost" size="sm" onClick={reset}>
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden />
            Reset
          </Action>
          <p className="text-[12px] text-graphite">
            Defaults and the 366-day maximum are enforced by the finance API.
          </p>
        </div>
      </form>
    </section>
  )
}

