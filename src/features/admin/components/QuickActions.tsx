import { useNavigate } from 'react-router-dom'
import { ChefHat, LayoutGrid, Plus, Receipt, ReceiptText, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CUSTOMER_SITE } from '@/lib/appMode'

/** The jobs an owner or manager starts most often from the dashboard. Coupons only work on the online checkout. */
const QUICK_ACTIONS: Array<{ label: string; icon: typeof Plus; to: string; primary?: boolean }> = [
  { label: 'Quick Bill', icon: ReceiptText, to: '/staff/quick-bill', primary: true },
  { label: 'Waiter screen', icon: LayoutGrid, to: '/staff' },
  { label: 'Kitchen screen', icon: ChefHat, to: '/staff/kitchen' },
  { label: 'Add dish', icon: Plus, to: '/admin/menu?new=1' },
  { label: 'Bill settings', icon: Receipt, to: '/admin/settings' },
  ...(CUSTOMER_SITE ? [{ label: 'Coupons', icon: Tag, to: '/admin/coupons' }] : []),
]

export function QuickActions() {
  const navigate = useNavigate()

  return (
    <>
      {QUICK_ACTIONS.map((action) => (
        <Button
          key={action.label}
          variant={action.primary ? 'default' : 'outline'}
          size="sm"
          className="gap-1.5"
          onClick={() => navigate(action.to)}
        >
          <action.icon className="size-3.5" />
          {action.label}
        </Button>
      ))}
    </>
  )
}
