import { useNavigate } from 'react-router-dom'
import { ChefHat, LayoutGrid, Plus, Receipt, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** The jobs an owner or manager starts most often from the dashboard. */
const QUICK_ACTIONS: Array<{ label: string; icon: typeof Plus; to: string; primary?: boolean }> = [
  { label: 'Waiter screen', icon: LayoutGrid, to: '/staff', primary: true },
  { label: 'Kitchen screen', icon: ChefHat, to: '/staff/kitchen' },
  { label: 'Add dish', icon: Plus, to: '/admin/menu?new=1' },
  { label: 'Bill settings', icon: Receipt, to: '/admin/settings' },
  { label: 'Coupons', icon: Tag, to: '/admin/coupons' },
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
