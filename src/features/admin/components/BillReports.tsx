import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { RevenueChart } from '@/features/admin/components/RevenueChart'
import { TopSellingList } from '@/features/admin/components/TopSellingList'
import type { DayRevenue, TopSellingItem } from '@/features/admin/lib/backendAnalytics'
import { adminApiGet } from '@/lib/api/adminClient'
import { fetchAdminDineInSessions } from '@/lib/api/adminDineInApi'
import type { TableSessionDto } from '@/lib/api/types'

const DAYS = 14
const CLOSED = 3

/** A date as the sales summary takes it (YYYY-MM-DD), in India time. */
function indiaDate(date: Date) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

interface DayTotals {
  days: { date: string; total: number; dineInBills: number }[]
}

/** Best sellers from bills: quantity and money per dish (complimentary items count, but add no money). */
function topDishes(sessions: TableSessionDto[], limit: number): TopSellingItem[] {
  const byDish = new Map<string, TopSellingItem>()
  for (const session of sessions) {
    if (session.status !== CLOSED) continue
    for (const round of session.rounds) {
      for (const item of round.items) {
        const entry = byDish.get(item.productId) ?? {
          itemId: item.productId,
          name: item.productName,
          quantitySold: 0,
          revenue: 0,
        }
        entry.quantitySold += item.quantity
        entry.revenue += item.isComped ? 0 : item.lineTotal
        byDish.set(item.productId, entry)
      }
    }
  }
  return [...byDish.values()].sort((a, b) => b.quantitySold - a.quantitySold).slice(0, limit)
}

/**
 * The owner's reports when the app only bills at the counter and tables: sales per day for two weeks (from the
 * server's day totals, so every bill counts) and the best-selling dishes from the latest bills.
 */
export function BillReports() {
  const [salesByDay, setSalesByDay] = useState<DayRevenue[]>([])
  const [dishes, setDishes] = useState<TopSellingItem[]>([])
  const [billsLooked, setBillsLooked] = useState(0)

  useEffect(() => {
    let cancelled = false
    const today = new Date()
    const first = new Date(today)
    first.setDate(today.getDate() - (DAYS - 1))

    adminApiGet<DayTotals>('/api/admin/reports/sales-summary', {
      from: indiaDate(first),
      to: indiaDate(today),
    })
      .then((summary) => {
        if (cancelled) return
        const totals = new Map(summary.days.map((d) => [d.date.slice(0, 10), d]))
        const buckets: DayRevenue[] = []
        for (let i = 0; i < DAYS; i++) {
          const date = new Date(first)
          date.setDate(first.getDate() + i)
          const day = totals.get(indiaDate(date))
          buckets.push({
            label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
            date: date.toISOString(),
            revenue: day?.total ?? 0,
            orderCount: day?.dineInBills ?? 0,
          })
        }
        setSalesByDay(buckets)
      })
      .catch(() => {
        // The sales summary card above already says when reports can't load.
      })

    fetchAdminDineInSessions()
      .then((sessions) => {
        if (cancelled) return
        setDishes(topDishes(sessions, 8))
        setBillsLooked(sessions.filter((s) => s.status === CLOSED).length)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card>
        <CardContent className="p-5">
          <h2 className="mb-4 font-display text-base font-semibold">Sales, last 14 days</h2>
          <RevenueChart data={salesByDay} />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-5">
          <h2 className="font-display text-base font-semibold">Best-selling dishes</h2>
          <p className="mb-4 text-xs text-muted-foreground">From the latest {billsLooked} bills</p>
          <TopSellingList items={dishes} />
        </CardContent>
      </Card>
    </div>
  )
}
