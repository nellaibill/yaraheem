import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Menu as MenuIcon, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'
import { AdminSidebar } from '@/components/layout/AdminSidebar'
import { LicenceBanner } from '@/components/LicenceBanner'
import { seedDemoDataIfNeeded } from '@/features/admin/lib/adminStore'
import { useAdminAuth } from '@/features/admin/hooks/useAdminAuth'
import { useStaffAuth } from '@/features/staff/hooks/useStaffAuth'
import { CUSTOMER_SITE, SIGN_IN_PATH } from '@/lib/appMode'
import { OrderSoundButton } from '@/features/orders/OrderSoundButton'
import { useNewOnlineOrderAlert } from '@/features/orders/useNewOnlineOrderAlert'
import { useShopIdentity } from '@/hooks/useShopIdentity'

/** Back-office frame: white left menu, white top bar, light grey page. */
export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { admin, logout } = useAdminAuth()
  const staffAuth = useStaffAuth()
  const { name: shopName } = useShopIdentity()
  const navigate = useNavigate()

  useEffect(() => {
    seedDemoDataIfNeeded()
  }, [])

  // Online ordering on: ring and pop up when a new online order comes in, on any admin page.
  useNewOnlineOrderAlert(CUSTOMER_SITE)

  function handleLogout() {
    // One sign-in opened the admin pages and the billing screens: sign out of both.
    logout()
    staffAuth.logout()
    navigate(SIGN_IN_PATH, { replace: true })
  }

  const initial = (admin?.name ?? 'A').trim().charAt(0).toUpperCase()

  return (
    <div className="bg-background flex min-h-screen">
      <a
        href="#admin-main-content"
        className="bg-primary text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-4 focus:py-2 sr-only"
      >
        Skip to content
      </a>
      <aside className="bg-sidebar text-sidebar-foreground border-r sticky top-0 hidden h-screen w-[232px] shrink-0 overflow-y-auto lg:block">
        <AdminSidebar />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="bg-sidebar text-sidebar-foreground w-[232px] border-0 p-0">
          <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
          <AdminSidebar onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-card sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open admin menu">
              <MenuIcon className="size-5" />
            </Button>
            <span className="text-muted-foreground flex min-w-0 items-center gap-2 text-sm">
              <Store className="size-4 shrink-0" />
              <span className="text-foreground truncate font-medium">{shopName}</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            {CUSTOMER_SITE && <OrderSoundButton className="gap-1.5" />}
            {admin && (
              <span className="flex items-center gap-2">
                <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-full text-sm font-semibold">
                  {initial}
                </span>
                <span className="hidden leading-tight sm:block">
                  <span className="block text-sm font-semibold">{admin.name}</span>
                  <span className="text-muted-foreground block text-xs">Admin</span>
                </span>
              </span>
            )}
            <Button variant="ghost" size="sm" className="text-muted-foreground gap-1.5" onClick={handleLogout}>
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>
        <main id="admin-main-content" className="flex-1 p-4 sm:p-6">
          <LicenceBanner />
          <Outlet />
        </main>
      </div>
      <Toaster position="top-center" />
    </div>
  )
}
