import { Navigate, Outlet } from 'react-router-dom'
import { useAdminAuth } from '@/features/admin/hooks/useAdminAuth'
import { CUSTOMER_SITE, SIGN_IN_PATH } from '@/lib/appMode'

export function RequireAdminAuth() {
  const { isAuthenticated } = useAdminAuth()
  // The one sign-in page (role, username, password); the old email page is only kept for the website demo.
  if (!isAuthenticated)
    return <Navigate to={CUSTOMER_SITE ? '/admin/login' : SIGN_IN_PATH} replace />
  return <Outlet />
}
