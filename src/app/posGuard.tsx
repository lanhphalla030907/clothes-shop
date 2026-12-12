import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { RouteFallback } from '@/app/RouteFallback'
import { useAuth } from '@/features/auth/useAuth'
import { loginPathFor, landingPathFor } from '@/features/auth/returnTo'

/**
 * Everything under `/admin/pos` requires an ADMIN or CASHIER session.
 *
 * `isInitializing` renders the shared fallback rather than redirecting.
 * Unauthenticated users are sent to login. Unauthorized roles are sent to
 * their landing page (not the login page, since they *are* signed in).
 */
export function RequirePosAccess() {
  const { isInitializing, isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (isInitializing) return <RouteFallback />
  if (!isAuthenticated) return <Navigate to={loginPathFor(`${location.pathname}${location.search}`)} replace />
  if (user?.role !== 'ADMIN' && user?.role !== 'CASHIER') {
    return <Navigate to={landingPathFor(user?.role)} replace />
  }

  return <Outlet />
}