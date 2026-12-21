import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Calendar,
  ChevronRight,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { displayName, useAuth } from '@/features/auth/useAuth'
import { NotificationCenter } from '@/features/notifications/NotificationCenter'
import { formatBusinessCurrentDate } from '@/features/cashier/reporting'
import { resolveStoreLogoUrl, resolveStoreName } from '@/features/storeSettings/defaults'
import { useStoreSettings } from '@/features/storeSettings/useStoreSettings'
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll'

type CashierNavItem = {
  label: string
  to: string
  icon: LucideIcon
  exact: boolean
}

const CASHIER_NAV_ITEMS: ReadonlyArray<CashierNavItem> = [
  { label: 'Dashboard', to: '/cashier', icon: LayoutDashboard, exact: true },
  { label: 'Point of Sale', to: '/admin/pos', icon: ReceiptText, exact: true },
  { label: 'Sales History', to: '/cashier/sales', icon: History, exact: false },
  { label: 'My Profile', to: '/cashier/profile', icon: User, exact: false },
]

const navLinkClasses = (isActive: boolean) =>
  [
    'group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors',
    isActive
      ? 'bg-ink text-paper shadow-xs font-semibold'
      : 'text-graphite hover:bg-bone hover:text-ink',
  ].join(' ')

const initials = (first?: string, last?: string): string => {
  const letters = `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase()
  return letters.length === 2 ? letters : letters || '—'
}

export function CashierLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, logout } = useAuth()
  const { settings } = useStoreSettings()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useLockBodyScroll(mobileOpen)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])

  useEffect(() => {
    if (!mobileOpen) return undefined
    closeButton.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMobileOpen(false)
      menuButton.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  const storeName = resolveStoreName(settings.storeName)
  const logoUrl = resolveStoreLogoUrl(settings.storeLogoUrl)
  const cashierName = displayName(user) || user?.email || 'Cashier'
  const roleBadgeLabel = user?.role === 'ADMIN' ? 'ADMIN' : 'CASHIER'
  const currentDate = formatBusinessCurrentDate()

  const activeItem =
    CASHIER_NAV_ITEMS.find((item) => item.to === pathname) ??
    CASHIER_NAV_ITEMS.find(
      (item) => item.to !== '/cashier' && pathname.startsWith(`${item.to}/`),
    ) ??
    CASHIER_NAV_ITEMS[0]

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const renderNav = (onNavigate?: () => void) => (
    <ul className="space-y-1">
      {CASHIER_NAV_ITEMS.map(({ label, to, icon: Icon, exact }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={exact}
            onClick={onNavigate}
            className={({ isActive }) => navLinkClasses(isActive)}
          >
            <Icon size={17} strokeWidth={1.75} aria-hidden className="shrink-0" />
            <span>{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex min-h-svh bg-canvas font-sans text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:rounded-md focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-line bg-paper lg:flex">
        <div className="flex min-h-0 flex-1 flex-col">
          <Link
            to="/cashier"
            className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-5"
          >
            <img
              src={logoUrl}
              alt={storeName}
              className="size-8 rounded-lg border border-line bg-paper-pure object-contain p-1"
            />
            <div className="min-w-0">
              <span className="block truncate text-[14px] font-extrabold tracking-[0.06em] uppercase text-ink">
                {storeName}
              </span>
              <span className="block text-[10px] font-semibold tracking-wider text-graphite uppercase">
                Cashier Terminal
              </span>
            </div>
          </Link>

          {/* Cashier identity card */}
          <div className="border-b border-line p-3">
            <div className="flex items-center gap-2.5 rounded-lg border border-line-soft bg-paper-pure p-2.5 shadow-xs">
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-md bg-ink font-mono text-[11px] font-semibold text-paper"
              >
                {initials(user?.firstName, user?.lastName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {cashierName}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <AdminBadge variant="info" size="sm">
                    {roleBadgeLabel}
                  </AdminBadge>
                </div>
              </div>
            </div>
          </div>

          <nav aria-label="Cashier navigation" className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
            <p className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-graphite/70">
              Workspace
            </p>
            {renderNav()}
          </nav>
        </div>

        <div className="shrink-0 space-y-1 border-t border-line p-3">
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-[12.5px] font-medium text-graphite transition-colors hover:bg-bone hover:text-ink"
            >
              <ShieldCheck size={15} strokeWidth={1.8} aria-hidden />
              <span>Admin Studio</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[12.5px] font-medium text-graphite transition-colors hover:bg-rose-50 hover:text-signal"
          >
            <LogOut size={15} strokeWidth={1.8} aria-hidden />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main content shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-md">
          <div className="container-admin flex h-16 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                ref={menuButton}
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open cashier navigation"
                aria-expanded={mobileOpen}
                className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-paper-pure text-ink shadow-xs transition-colors hover:border-ink hover:bg-ink hover:text-paper lg:hidden"
              >
                <Menu size={18} strokeWidth={1.75} />
              </button>

              {/* Mobile brand */}
              <Link to="/cashier" className="flex items-center gap-2 lg:hidden">
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="size-8 rounded-md border border-line bg-paper-pure object-contain p-1"
                />
                <span className="text-[13.5px] font-extrabold tracking-[0.06em] uppercase text-ink">
                  {storeName}
                </span>
              </Link>

              {/* Desktop breadcrumb */}
              <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-[13px] lg:flex">
                <Link
                  to="/cashier"
                  className="font-medium text-graphite transition-colors hover:text-ink"
                >
                  Cashier
                </Link>
                <ChevronRight size={13} className="shrink-0 text-ash" aria-hidden />
                <span className="truncate font-semibold text-ink">
                  {activeItem.label}
                </span>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
              <div className="hidden items-center gap-1.5 rounded-lg border border-line bg-paper-pure px-2.5 py-1.5 text-[12px] font-medium text-graphite md:flex">
                <Calendar size={13} className="text-ash" aria-hidden />
                <span className="tabular-nums">{currentDate}</span>
              </div>

              <NotificationCenter />

              <div className="hidden items-center gap-2.5 border-l border-line pl-3 sm:flex">
                <div className="text-right">
                  <p className="max-w-36 truncate text-[13px] font-semibold leading-tight text-ink">
                    {cashierName}
                  </p>
                  <div className="mt-0.5 flex justify-end">
                    <AdminBadge variant="info" size="sm">
                      {roleBadgeLabel}
                    </AdminBadge>
                  </div>
                </div>
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-md bg-ink font-mono text-[11px] font-semibold text-paper"
                >
                  {initials(user?.firstName, user?.lastName)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-paper-pure px-2.5 text-[12.5px] font-medium text-graphite transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-signal"
              >
                <LogOut size={14} strokeWidth={1.8} aria-hidden />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="flex-1">
          <div className="container-admin py-6 sm:py-8">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile / Tablet navigation drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[90] bg-ink/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cashier navigation"
            className="flex h-full w-[85vw] max-w-[300px] flex-col border-r border-line bg-paper shadow-raised"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
              <Link
                to="/cashier"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="size-8 rounded-lg border border-line bg-paper-pure object-contain p-1"
                />
                <div>
                  <span className="block text-[14px] font-extrabold uppercase text-ink">
                    {storeName}
                  </span>
                  <span className="block text-[10px] font-semibold tracking-wider text-graphite uppercase">
                    Cashier Terminal
                  </span>
                </div>
              </Link>
              <button
                ref={closeButton}
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close cashier navigation"
                className="grid size-9 place-items-center rounded-md text-graphite hover:text-ink"
              >
                <X size={19} strokeWidth={1.8} />
              </button>
            </div>

            <div className="border-b border-line p-3">
              <div className="flex items-center gap-2.5 rounded-lg border border-line-soft bg-paper-pure p-2.5">
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-md bg-ink font-mono text-[11px] font-semibold text-paper"
                >
                  {initials(user?.firstName, user?.lastName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {cashierName}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <AdminBadge variant="info" size="sm">
                      {roleBadgeLabel}
                    </AdminBadge>
                    <span className="text-[11px] text-graphite">{currentDate}</span>
                  </div>
                </div>
              </div>
            </div>

            <nav aria-label="Cashier mobile navigation" className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
              {renderNav(() => setMobileOpen(false))}
            </nav>

            <div className="shrink-0 space-y-1 border-t border-line p-3">
              {user?.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-[12.5px] font-medium text-graphite transition-colors hover:bg-bone hover:text-ink"
                >
                  <ShieldCheck size={15} strokeWidth={1.8} aria-hidden />
                  <span>Admin Studio</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[12.5px] font-medium text-graphite transition-colors hover:bg-rose-50 hover:text-signal"
              >
                <LogOut size={15} strokeWidth={1.8} aria-hidden />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
