import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { RouteFallback } from '@/app/RouteFallback'
import { useAuth } from '@/features/auth/useAuth'
import { landingPathFor, loginPathFor } from '@/features/auth/returnTo'

/**
 * Only CASHIER and ADMIN accounts may enter the cashier workspace.
 */
export function RequireCashierRoute() {
  const { isInitializing, isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (isInitializing) return <RouteFallback />
  if (!isAuthenticated) return <Navigate to={loginPathFor(`${location.pathname}${location.search}`)} replace />
  if (user?.role !== 'CASHIER' && user?.role !== 'ADMIN') {
    return <Navigate to={landingPathFor(user?.role)} replace />
  }

  return <Outlet />
}
