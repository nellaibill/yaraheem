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
  ReceiptText,
  Settings,
  Tag,
  UtensilsCrossed,
  Users,
} from 'lucide-react'
import { PRODUCT } from '@/lib/constants'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { CUSTOMER_HOME, CUSTOMER_SITE } from '@/lib/appMode'
import { cn } from '@/lib/utils'
import { pathFeatures, useFeature } from '@/lib/licence'

/** Billing first: the counter bill and the tables are what a restaurant runs on every day. `online` items only fill up from the customer site. */
const ADMIN_NAV = [
  { label: 'Quick Bill', to: '/staff/quick-bill', icon: ReceiptText },
  { label: 'Dashboard', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Tables & Bills', to: '/admin/dinein', icon: LayoutGrid },
  { label: 'Menu', to: '/admin/menu', icon: UtensilsCrossed },
  { label: 'Online Orders', to: '/admin/orders', icon: Receipt, online: true },
  { label: 'Customers', to: '/admin/customers', icon: Users, online: true },
  { label: 'Delivery Partners', to: '/admin/delivery-partners', icon: Bike, online: true },
  { label: 'Coupons', to: '/admin/coupons', icon: Tag, online: true },
  { label: 'Inquiries', to: '/admin/inquiries', icon: Inbox, online: true },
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
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <UtensilsCrossed className="size-4.5" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-bold text-foreground">{PRODUCT.name}</p>
          <p className="truncate text-xs text-muted-foreground">{shopName}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {ADMIN_NAV.filter(
          (item) => has(pathFeatures[item.to]) && (CUSTOMER_SITE || !item.online),
        ).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-primary/10 font-medium text-primary'
                  : 'text-sidebar-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <item.icon className="size-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      {CUSTOMER_SITE && (
        <div className="border-t p-4">
          <NavLink
            to={CUSTOMER_HOME}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ExternalLink className="size-3.5" />
            Customer ordering site
          </NavLink>
        </div>
      )}
    </div>
  )
}
