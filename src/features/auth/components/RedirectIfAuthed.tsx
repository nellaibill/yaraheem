import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { CUSTOMER_HOME } from '@/lib/appMode'

export function RedirectIfAuthed() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to={CUSTOMER_HOME} replace />
  return <Outlet />
}
