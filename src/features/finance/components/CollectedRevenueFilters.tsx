import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, Coins, LineChart, RotateCcw, SlidersHorizontal } from 'lucide-react'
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
      className="filter-bar overflow-hidden rounded-xl border border-line bg-paper-pure shadow-xs"
      aria-label="Collected revenue filters"
    >
      {/* Compact header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <SlidersHorizontal size={13} className="text-graphite" aria-hidden />
          <h2 className="text-[14px] font-semibold text-ink">
            Collected revenue filters
          </h2>
        </div>
        <p className="text-[11.5px] text-graphite">
          <span className="font-medium text-ink">{rangeLabel}</span>
          <span className="mx-1.5 text-ash">·</span>
          {granularityLabel(granularity)} · {PHNOM_PENH_TIME_ZONE}
        </p>
      </div>

      {/* Quick range + active chips on one row */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-bone/40 px-4 py-2.5 sm:px-5">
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
              className={`min-h-7 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'border-ink bg-ink text-paper shadow-xs'
                  : 'border-line bg-paper-pure text-graphite hover:border-ink hover:text-ink'
              }`}
            >
              {preset.label}
            </button>
          )
        })}

        <span className="mx-1 hidden h-4 w-px bg-line sm:block" />

        <FilterChip icon={CalendarDays}>{rangeLabel}</FilterChip>
        <FilterChip icon={Coins}>
          {filters.currency ?? 'All currencies'}
        </FilterChip>
        <FilterChip icon={LineChart}>
          {granularityLabel(granularity)} trend
        </FilterChip>
      </div>

      {/* Form */}
      <form onSubmit={submit} className="space-y-4 px-4 py-4 sm:px-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField
            type="date"
            name="collected-from"
            label="Start date"
            value={draft.from}
            onChange={(event) =>
              setDraft((current) => ({ ...current, from: event.target.value }))
            }
          />
          <TextField
            type="date"
            name="collected-to"
            label="End date"
            value={draft.to}
            onChange={(event) =>
              setDraft((current) => ({ ...current, to: event.target.value }))
            }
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
          >
            <option value="">All currencies</option>
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </SelectField>
        </div>

        {/* Granularity inline with actions */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11.5px] font-medium text-ink">
            Trend granularity
          </span>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Collected revenue trend granularity"
          >
            {FINANCE_GRANULARITY_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={granularity === option.value}
                onClick={() => onGranularityChange(option.value)}
                className={`min-h-8 rounded-lg border px-3 text-[11.5px] font-medium transition-colors ${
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

        <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-3">
          <Action type="submit" size="sm">
            Apply filters
          </Action>
          <Action type="button" variant="ghost" size="sm" onClick={reset}>
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden />
            Reset
          </Action>
          <p className="text-[11.5px] text-graphite">
            Max window 366 days · enforced by API
          </p>
        </div>
      </form>
    </section>
  )
}