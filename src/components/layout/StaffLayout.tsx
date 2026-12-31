import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ChefHat,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  ReceiptText,
  UtensilsCrossed,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { useStaffAuth } from '@/features/staff/hooks/useStaffAuth'
import { useAdminAuth } from '@/features/admin/hooks/useAdminAuth'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { SIGN_IN_PATH } from '@/lib/appMode'
import { cn } from '@/lib/utils'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex shrink-0 flex-col items-center gap-0.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm',
    isActive
      ? 'bg-primary/10 text-primary'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  )

export function StaffLayout() {
  const { staff, logout } = useStaffAuth()
  const adminAuth = useAdminAuth()
  const { name: shopName } = useShopIdentity()
  const navigate = useNavigate()

  const roles = staff?.roles ?? []
  const canRunFloor = roles.some((r) => r === 'Waiter' || r === 'Admin')
  const canRunKitchen = roles.some((r) => r === 'Kitchen' || r === 'Admin')
  const isOwner = roles.includes('Admin')

  function handleLogout() {
    // One sign-in opened everything, so one sign-out closes everything.
    logout()
    adminAuth.logout()
    toast.success('Signed out')
    navigate(SIGN_IN_PATH, { replace: true })
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-40 border-b bg-card">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5 2xl:max-w-[1600px]">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <UtensilsCrossed className="size-4.5" />
          </span>
          <div className="hidden min-w-0 leading-tight sm:block">
            <p className="truncate text-sm font-semibold">{shopName}</p>
            <p className="truncate text-xs text-muted-foreground">{staff?.name}</p>
          </div>
          <nav className="flex flex-1 gap-0.5 overflow-x-auto sm:ml-4 sm:gap-1">
            {canRunFloor && (
              <>
                <NavLink to="/staff/quick-bill" className={navLinkClass}>
                  <ReceiptText className="size-4" />
                  Quick Bill
                </NavLink>
                <NavLink to="/staff" end className={navLinkClass}>
                  <LayoutGrid className="size-4" />
                  Tables
                </NavLink>
              </>
            )}
            {canRunKitchen && (
              <NavLink to="/staff/kitchen" className={navLinkClass}>
                <ChefHat className="size-4" />
                Kitchen
              </NavLink>
            )}
            {isOwner && (
              <NavLink to="/admin" className={navLinkClass}>
                <LayoutDashboard className="size-4" />
                Admin
              </NavLink>
            )}
          </nav>
          <Button
            variant="ghost"
            className="shrink-0 gap-1.5 px-3 text-muted-foreground"
            onClick={handleLogout}
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-4 sm:py-5 2xl:max-w-[1600px]">
        <Outlet />
      </main>
      <Toaster position="top-center" />
    </div>
  )
}
