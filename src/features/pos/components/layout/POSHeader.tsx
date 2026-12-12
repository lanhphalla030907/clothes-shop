import { Link } from 'react-router-dom'
import { Bell, ChevronRight, Settings, UserPlus } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'

export function POSHeader() {
  const { user } = useAuth()

  return (
    <header className="flex h-20 shrink-0 items-center justify-between bg-white px-6 lg:px-8 border-b border-gray-100 z-20">
      {/* Left: Page Title / Breadcrumbs */}
      <div className="flex items-center gap-4">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">
            Create Transaction
          </h1>
          <div className="hidden sm:flex items-center text-xs font-medium text-gray-500 mt-0.5">
            <Link to="/admin" className="hover:text-gray-900 transition-colors">
              Dashboard
            </Link>
            <ChevronRight size={12} className="mx-1 text-gray-400" />
            <span className="text-gray-900">Point of Sale</span>
          </div>
        </div>
      </div>

      {/* Right: Actions & Profile */}
      <div className="flex items-center gap-3">
        {/* Action Icons */}
        <button 
          className="grid size-10 place-items-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          aria-label="Notifications"
        >
          <Bell size={18} />
        </button>
        <button 
          className="grid size-10 place-items-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          aria-label="Settings"
        >
          <Settings size={18} />
        </button>

        {/* Divider */}
        <span className="hidden sm:block h-6 w-px bg-gray-200 mx-1" />

        {/* New Access Button */}
        <button className="hidden md:flex items-center gap-2 h-10 px-4 rounded-full border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all">
          <UserPlus size={16} />
          New Access
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-2 pl-1 sm:pl-2 cursor-pointer group">
          <div className="relative">
            <div className="grid size-10 place-items-center rounded-full bg-gray-900 text-sm font-bold text-white shadow-sm ring-2 ring-white group-hover:ring-gray-100 transition-all">
              {user?.firstName?.[0] || 'U'}
              {user?.lastName?.[0] || 'S'}
            </div>
            {/* Status Indicator */}
            <span className="absolute bottom-0 right-0 size-3 rounded-full bg-emerald-500 border-2 border-white"></span>
          </div>
          <div className="hidden lg:flex flex-col">
            <span className="text-sm font-semibold text-gray-900 leading-tight">
              {user?.firstName} {user?.lastName}
            </span>
            <span className="text-xs text-gray-500">
              {user?.role || 'Cashier'}
            </span>
          </div>
          <ChevronRight size={16} className="text-gray-400 rotate-90 ml-1 hidden lg:block" />
        </div>
      </div>
    </header>
  )
}