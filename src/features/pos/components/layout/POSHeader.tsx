import { Link } from 'react-router-dom'
import { ChevronRight, LayoutDashboard, Clock3 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { useStoreSettings } from '@/features/storeSettings/useStoreSettings'
import { resolveStoreLogoUrl, resolveStoreName } from '@/features/storeSettings/defaults'

type PosCurrency = 'USD' | 'KHR'

interface POSHeaderProps {
  displayCurrency: PosCurrency
  onCurrencyChange: (currency: PosCurrency) => void
  rateReady: boolean
}

const formatNow = (d: Date) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d)

export function POSHeader({ displayCurrency, onCurrencyChange, rateReady }: POSHeaderProps) {
  const { user } = useAuth()
  const { settings } = useStoreSettings()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const storeName = resolveStoreName(settings.storeName)
  const logoUrl = resolveStoreLogoUrl(settings.storeLogoUrl)
  const cashierName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'Cashier'
  const roleLabel = user?.role === 'ADMIN' ? 'Admin' : user?.role === 'CASHIER' ? 'Cashier' : (user?.role ?? '')

  return (
    <header className="sticky top-0 z-20 border-b border-[#E8E3DD] bg-[#FAF8F5]/95 backdrop-blur">
      <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Brand + context */}
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex items-center gap-3">
            <img
              src={logoUrl}
              alt={storeName}
              className="h-9 w-9 rounded-md border border-[#E8E3DD] bg-white object-contain p-1"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold tracking-[0.08em] text-[#3A3632]">
                  {storeName}
                </span>
                <span className="rounded-full bg-[#3A3632] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF8F5]">
                  POS
                </span>
              </div>
              <div className="mt-0.5 hidden items-center text-xs text-[#8A847E] sm:flex">
                <Link
                  to={user?.role === 'CASHIER' ? '/cashier' : '/admin'}
                  className="inline-flex items-center gap-1 hover:text-[#3A3632] transition-colors"
                >
                  <LayoutDashboard size={12} />
                  <span>Dashboard</span>
                </Link>
                <ChevronRight size={12} className="mx-1 text-[#B5AEA8]" />
                <span className="text-[#6E6964]">Point of Sale</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: date/time + currency + cashier */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="hidden items-center gap-1.5 text-xs text-[#8A847E] md:flex">
            <Clock3 size={13} className="text-[#A39D97]" />
            <span className="tabular-nums">{formatNow(now)}</span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[#E2DCD6] bg-white px-2 py-1.5">
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.12em] text-[#8A847E] sm:inline">
              Currency
            </span>
            <div className="inline-flex rounded-md bg-[#F3EFEB] p-0.5">
              {(['USD', 'KHR'] as const).map((code) => {
                const active = displayCurrency === code
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onCurrencyChange(code)}
                    className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#3A3632] text-[#FAF8F5] shadow-sm'
                        : 'text-[#6E6964] hover:text-[#3A3632]'
                    }`}
                    aria-pressed={active}
                    title={code === 'KHR' && !rateReady ? 'Exchange rate missing or invalid' : undefined}
                  >
                    {code === 'USD' ? 'USD $' : 'KHR ៛'}
                  </button>
                )
              })}
            </div>
            {displayCurrency === 'KHR' && !rateReady ? (
              <span className="text-[10px] font-medium text-amber-700">Rate missing</span>
            ) : null}
          </div>

          <div className="flex items-center gap-3 border-l border-[#E8E3DD] pl-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight text-[#3A3632]">{cashierName}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#8A847E]">{roleLabel}</p>
            </div>
            <div
              className="grid size-9 place-items-center rounded-full border border-[#DDD6CF] bg-[#F5F1EC] text-xs font-semibold text-[#5C5752]"
              title={cashierName}
              aria-label={`Signed in as ${cashierName}`}
            >
              {(user?.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
