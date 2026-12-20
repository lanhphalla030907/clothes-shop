import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/account/Skeleton'

export type StatTone =
  | 'default'
  | 'emerald'
  | 'blue'
  | 'violet'
  | 'amber'
  | 'rose'

type AdminStatCardProps = {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: LucideIcon
  loading?: boolean
  trend?: {
    value: string
    positive?: boolean
  }
  emphasis?: boolean
  tone?: StatTone
  className?: string
}

const ICON_TONE: Record<StatTone, string> = {
  default: 'text-slate-400',
  emerald: 'text-emerald-500',
  blue: 'text-blue-500',
  violet: 'text-violet-500',
  amber: 'text-amber-500',
  rose: 'text-rose-500',
}

export function AdminStatCard({
  label,
  value,
  hint,
  icon: Icon,
  loading = false,
  trend,
  emphasis = false,
  tone = 'default',
  className = '',
}: AdminStatCardProps) {
  return (
    <div
      className={`flex h-full min-w-0 flex-col rounded-xl border bg-white p-4 transition-colors duration-200 sm:p-5 ${
        emphasis
          ? 'border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
          : 'border-slate-200/80 hover:border-slate-300'
      } ${className}`}
    >
      {/* Label row */}
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
          {label}
        </span>
        {Icon && (
          <Icon
            size={15}
            strokeWidth={1.9}
            className={`shrink-0 ${ICON_TONE[tone]}`}
            aria-hidden
          />
        )}
      </div>

      {/* Value */}
      <div className="mt-3 min-w-0">
        {loading ? (
          <Skeleton className="h-7 w-24 rounded-md" />
        ) : (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <div
              className={`min-w-0 font-sans font-bold leading-none tracking-tight text-slate-900 tabular-nums ${
                emphasis ? 'text-[1.85rem]' : 'text-[1.6rem]'
              }`}
            >
              {value}
            </div>
            {trend && (
              <span
                className={`text-[11px] font-semibold ${
                  trend.positive ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {trend.positive ? '↑' : '↓'} {trend.value}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1" />

      {/* Hint pinned at bottom */}
      {hint && (
        <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
          {hint}
        </p>
      )}
    </div>
  )
}