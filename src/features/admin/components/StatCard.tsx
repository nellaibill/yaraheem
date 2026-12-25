import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/** A figure card as in the other AllBizERP editions: small label, large number, one line of detail. */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  to,
  size = 'default',
  accent = 'primary',
}: {
  icon?: LucideIcon
  label: string
  value: string
  hint?: string
  /** Makes the whole card a link to the page behind the figure. */
  to?: string
  size?: 'default' | 'large'
  accent?: 'primary' | 'gold'
}) {
  const body = (
    <Card className={cn('h-full', to && 'hover:border-primary/40 transition-colors')}>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-muted-foreground text-sm">{label}</p>
          <p className={cn('mt-1 font-semibold tabular-nums', size === 'large' ? 'text-4xl' : 'text-2xl')}>{value}</p>
          {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
        </div>
        {Icon && (
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg',
              accent === 'primary' ? 'bg-primary/10 text-primary' : 'bg-gold/15 text-amber-700',
            )}
          >
            <Icon className="size-4.5" />
          </span>
        )}
      </CardContent>
    </Card>
  )
  return to ? (
    <Link to={to} className="block h-full rounded-lg focus-visible:outline-2">
      {body}
    </Link>
  ) : (
    body
  )
}
