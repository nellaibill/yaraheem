import { Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bike, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { useDeliveryAuth } from '@/features/delivery/hooks/useDeliveryAuth'

export function DeliveryLayout() {
  const { partner, logout } = useDeliveryAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    toast.success('Logged out')
    navigate('/delivery/login', { replace: true })
  }

  return (
    <div className="bg-background min-h-screen">
      <header className="bg-card sticky top-0 z-40 border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
              <Bike className="size-4.5" />
            </span>
            <div className="leading-none">
              <p className="text-sm font-semibold">{partner?.name}</p>
              {partner && <p className="text-muted-foreground mt-1 text-[11px]">Delivery partner</p>}
            </div>
          </div>
          <Button variant="ghost" size="sm" className="text-muted-foreground gap-1.5" onClick={handleLogout}>
            <LogOut className="size-4" />
            Logout
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Outlet />
      </main>
      <Toaster position="top-center" />
    </div>
  )
}
