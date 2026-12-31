import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { POS_HOME, SIGN_IN_PATH } from '@/lib/appMode'

export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  // The restaurant's own app opens on the staff sign-in, not the customer site's mobile number and OTP.
  if (POS_HOME && pathname === '/') return <Navigate to={SIGN_IN_PATH} replace />
  if (!isAuthenticated) return <Navigate to="/splash" replace />
  return <Outlet />
}
