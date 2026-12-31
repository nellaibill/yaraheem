import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ChefHat, LayoutDashboard, LayoutGrid, LogOut, ReceiptText, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { useStaffAuth } from '@/features/staff/hooks/useStaffAuth'
import { useAdminAuth } from '@/features/admin/hooks/useAdminAuth'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { SIGN_IN_PATH } from '@/lib/appMode'
import { cn } from '@/lib/utils'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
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
    <div className="bg-muted/40 min-h-screen">
      <header className="bg-card sticky top-0 z-40 border-b">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
          <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
            <UtensilsCrossed className="size-4.5" />
          </span>
          <div className="hidden min-w-0 leading-tight sm:block">
            <p className="truncate text-sm font-semibold">{shopName}</p>
            <p className="text-muted-foreground truncate text-xs">{staff?.name}</p>
          </div>
          <nav className="ml-1 flex flex-1 gap-1 overflow-x-auto sm:ml-4">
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
          <Button variant="ghost" className="text-muted-foreground shrink-0 gap-1.5 px-3" onClick={handleLogout}>
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-5">
        <Outlet />
      </main>
      <Toaster position="top-center" />
    </div>
  )
}
