import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { RouteFallback } from '@/app/RouteFallback'
import { useAuth } from '@/features/auth/useAuth'
import { landingPathFor, loginPathFor } from '@/features/auth/returnTo'

export function RequireAuth() {
  const { isInitializing, isAuthenticated } = useAuth()
  const location = useLocation()

  if (isInitializing) return <RouteFallback />
  if (!isAuthenticated) return <Navigate to={loginPathFor(`${location.pathname}${location.search}`)} replace />

  return <Outlet />
}

/** Only active delivery staff may enter the delivery workspace. */
export function RequireDeliveryStaffRoute() {
  const { isInitializing, isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (isInitializing) return <RouteFallback />
  if (!isAuthenticated) return <Navigate to={loginPathFor(`${location.pathname}${location.search}`)} replace />
  if (user?.role !== 'DELIVERY_STAFF') {
    return <Navigate to={landingPathFor(user?.role)} replace />
  }

  return <Outlet />
}

export function RequireAdmin() {
  const { isInitializing, isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (isInitializing) return <RouteFallback />
  if (!isAuthenticated) return <Navigate to={loginPathFor(`${location.pathname}${location.search}`)} replace />
  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />

  return <Outlet />
}
