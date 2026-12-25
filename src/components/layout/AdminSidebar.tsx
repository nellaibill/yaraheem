import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  Bike,
  ExternalLink,
  History,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  Receipt,
  Settings,
  Tag,
  UtensilsCrossed,
  Users,
} from 'lucide-react'
import { PRODUCT } from '@/lib/constants'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { cn } from '@/lib/utils'
import { pathFeatures, useFeature } from '@/lib/licence'

/** Dine-in first: tables and bills are what a restaurant runs on every day. */
const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Tables & Bills', to: '/admin/dinein', icon: LayoutGrid },
  { label: 'Menu', to: '/admin/menu', icon: UtensilsCrossed },
  { label: 'Online Orders', to: '/admin/orders', icon: Receipt },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Delivery Partners', to: '/admin/delivery-partners', icon: Bike },
  { label: 'Coupons', to: '/admin/coupons', icon: Tag },
  { label: 'Inquiries', to: '/admin/inquiries', icon: Inbox },
  { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
  { label: 'Audit Log', to: '/admin/audit-log', icon: History },
  { label: 'Settings', to: '/admin/settings', end: true, icon: Settings },
  { label: 'Integrations', to: '/admin/settings/integrations', icon: KeyRound },
]

export function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { name: shopName } = useShopIdentity()
  const has = useFeature()

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 px-4">
        <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
          <UtensilsCrossed className="size-4.5" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-bold text-white">{PRODUCT.name}</p>
          <p className="text-sidebar-foreground/70 truncate text-xs">{shopName}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {ADMIN_NAV.filter((item) => has(pathFeatures[item.to])).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-sidebar-active font-medium text-white'
                  : 'text-sidebar-foreground hover:bg-white/10 hover:text-white',
              )
            }
          >
            <item.icon className="size-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <NavLink
          to="/"
          className="text-sidebar-foreground/70 flex items-center gap-1.5 text-xs font-medium hover:text-white"
        >
          <ExternalLink className="size-3.5" />
          Customer ordering site
        </NavLink>
      </div>
    </div>
  )
}
