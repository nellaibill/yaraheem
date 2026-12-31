import { motion } from 'framer-motion'
import { formatCurrency } from '@/lib/utils'
import type { DayRevenue } from '@/features/admin/lib/analytics'

export function RevenueChart({ data }: { data: DayRevenue[] }) {
  const max = Math.max(...data.map((d) => d.revenue), 1)

  return (
    <div className="flex h-48 items-end gap-1.5 sm:gap-3 lg:gap-4">
      {data.map((day, index) => {
        const heightPercent = (day.revenue / max) * 100
        return (
          <div
            key={day.date}
            className="flex min-w-0 flex-1 flex-col items-center gap-2"
            title={`${day.label}: ${formatCurrency(day.revenue)}`}
          >
            <span
              className={`truncate text-[10px] font-medium text-muted-foreground ${data.length > 7 ? 'hidden sm:block' : ''}`}
            >
              {day.revenue > 0 ? formatCurrency(day.revenue) : ''}
            </span>
            <div className="relative flex h-32 w-full items-end overflow-hidden rounded-md bg-muted">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${heightPercent}%` }}
                transition={{ duration: 0.6, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="w-full rounded-md bg-primary"
              />
            </div>
            <span className="truncate text-xs font-medium text-muted-foreground">{day.label}</span>
          </div>
        )
      })}
    </div>
  )
}
