import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  AlertCircle,
  Clock,
  IndianRupee,
  LayoutGrid,
  PackageX,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { StatCard } from '@/features/admin/components/StatCard'
import { DaySummaryWhatsApp } from '@/features/admin/components/DaySummaryWhatsApp'
import { BackupStatusCard } from '@/features/admin/components/BackupStatusCard'
import { SmsUsageCard } from '@/features/admin/components/SmsUsageCard'
import { RevenueChart } from '@/features/admin/components/RevenueChart'
import { TopSellingList } from '@/features/admin/components/TopSellingList'
import { KitchenQueue } from '@/features/admin/components/KitchenQueue'
import { OrderTimeline } from '@/features/admin/components/OrderTimeline'
import { QuickActions } from '@/features/admin/components/QuickActions'
import { useAdminAuth } from '@/features/admin/hooks/useAdminAuth'
import { useBillSettings } from '@/features/print/billPrint'
import { ORDER_STATUS_META } from '@/features/tracking/lib/backendOrderStatus'
import {
  getKitchenQueue,
  getPendingOrdersCount,
  getPopularCombos,
  getRevenueByDay,
  getTodayOrders,
  getTopSellingItems,
} from '@/features/admin/lib/backendAnalytics'
import { fetchAdminOrders, updateAdminOrderStatus } from '@/lib/api/adminOrdersApi'
import { fetchAdminCustomers } from '@/lib/api/adminCustomersApi'
import { fetchAdminDineInSessions, fetchAdminTables } from '@/lib/api/adminDineInApi'
import { ApiError } from '@/lib/api/client'
import { useMenuData } from '@/features/menu/hooks/useMenuData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatCurrency, cn } from '@/lib/utils'
import { CUSTOMER_SITE } from '@/lib/appMode'
import type {
  BackendOrderStatus,
  CustomerSummaryDto,
  DiningTableDto,
  OrderDto,
  TableSessionDto,
} from '@/lib/api/types'

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function isToday(isoDate: string) {
  return isSameDay(new Date(isoDate), new Date())
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong — please try again.'
}

const CANCELLED: BackendOrderStatus = 6

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}

const TABLE_STYLE: Record<DiningTableDto['status'], { label: string; tile: string; dot: string }> =
  {
    1: { label: 'Free', tile: 'border-border bg-card', dot: 'bg-emerald-500' },
    2: { label: 'Busy', tile: 'border-primary/40 bg-primary/5', dot: 'bg-primary' },
    3: { label: 'Needs cleaning', tile: 'border-amber-300 bg-amber-50', dot: 'bg-amber-500' },
  }

export default function AdminDashboardPage() {
  useDocumentTitle('Dashboard')
  const { admin } = useAdminAuth()
  const { settings: billSettings, loaded: billSettingsLoaded } = useBillSettings()
  const { items: menuItems } = useMenuData()
  const [orders, setOrders] = useState<OrderDto[]>([])
  const [customers, setCustomers] = useState<CustomerSummaryDto[]>([])
  const [tables, setTables] = useState<DiningTableDto[]>([])
  const [dineInSessions, setDineInSessions] = useState<TableSessionDto[]>([])
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    // With the customer site off there are no online orders or customers to load.
    Promise.all([
      CUSTOMER_SITE
        ? fetchAdminOrders({ pageSize: 100 })
        : Promise.resolve({ items: [] as OrderDto[] }),
      CUSTOMER_SITE ? fetchAdminCustomers() : Promise.resolve([] as CustomerSummaryDto[]),
      fetchAdminTables(),
      fetchAdminDineInSessions(),
    ])
      .then(([orderResult, customerResult, tableResult, dineInResult]) => {
        if (cancelled) return
        setOrders(orderResult.items)
        setCustomers(customerResult)
        setTables(tableResult)
        setDineInSessions(dineInResult)
      })
      .catch((error) => {
        if (!cancelled)
          toast.error('Could not load dashboard data', { description: errorMessage(error) })
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [version])

  function refresh() {
    setVersion((v) => v + 1)
  }

  // Dine-in: bills closed today, tables in use now.
  const billsToday = dineInSessions
    .filter((s) => s.status === 3 && s.closedAt && isToday(s.closedAt))
    .sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? ''))
  const dineInSalesToday = billsToday.reduce((sum, s) => sum + s.total, 0)
  const busyTables = tables.filter((t) => t.status === 2)
  const runningOnTables = busyTables.reduce((sum, t) => sum + (t.runningTotal ?? 0), 0)
  const waitingForBill = dineInSessions.filter((s) => s.status === 2).length

  // Online and delivery: today's orders that were not cancelled.
  const onlineToday = getTodayOrders(orders).filter((o) => o.status !== CANCELLED)
  const onlineSalesToday = onlineToday.reduce((sum, o) => sum + o.total, 0)
  const pendingOnline = getPendingOrdersCount(orders)

  const salesToday = dineInSalesToday + onlineSalesToday
  const billCount = billsToday.length + onlineToday.length

  // Last 7 days: dine-in bills plus online orders.
  const salesByDay = getRevenueByDay(orders.filter((o) => o.status !== CANCELLED)).map((day) => {
    const date = new Date(day.date)
    const dineIn = dineInSessions.filter(
      (s) => s.status === 3 && s.closedAt && isSameDay(new Date(s.closedAt), date),
    )
    return {
      ...day,
      revenue: day.revenue + dineIn.reduce((sum, s) => sum + s.total, 0),
      orderCount: day.orderCount + dineIn.length,
    }
  })

  const salesThisWeek = salesByDay.reduce((sum, day) => sum + day.revenue, 0)

  const topSelling = getTopSellingItems(orders)
  const popularCombos = getPopularCombos(orders, menuItems)
  const kitchenQueue = getKitchenQueue(orders)
  const recentOrders = orders.slice(0, 6)

  const missingDetails = billSettingsLoaded
    ? [
        !billSettings.shopName && "the restaurant's name",
        !billSettings.address && 'the address',
        !billSettings.phone && 'the phone number',
      ].filter(Boolean)
    : []

  async function handleKitchenAdvance(orderId: string, next: BackendOrderStatus) {
    try {
      await updateAdminOrderStatus(orderId, next)
      toast.success('Kitchen status updated')
      refresh()
    } catch (error) {
      toast.error('Could not update order', { description: errorMessage(error) })
    }
  }

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">Welcome, {admin?.name ?? 'Admin'}</h1>
        <p className="text-sm text-muted-foreground">{today}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <QuickActions />
        <DaySummaryWhatsApp />
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={refresh}
          aria-label="Refresh"
        >
          <RefreshCw className="size-3.5" />
        </Button>
      </div>

      <BackupStatusCard />

      {CUSTOMER_SITE && <SmsUsageCard />}

      {missingDetails.length > 0 && (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-medium">Finish setting up the restaurant</p>
                <p className="text-sm text-muted-foreground">
                  Bills print these. Still to fill in: {missingDetails.join(', ')}.
                </p>
              </div>
            </div>
            <Button asChild size="sm">
              <Link to="/admin/settings">Open bill settings</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading dashboard...</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <StatCard
              size="large"
              icon={IndianRupee}
              label="Sales today"
              value={formatCurrency(salesToday)}
              hint={
                CUSTOMER_SITE
                  ? `${billCount} bill${billCount === 1 ? '' : 's'} · dine-in ${formatCurrency(dineInSalesToday)} · online ${formatCurrency(onlineSalesToday)}`
                  : `${billCount} bill${billCount === 1 ? '' : 's'} today`
              }
            />
            <div className="grid grid-cols-2 gap-4">
              <StatCard
                icon={LayoutGrid}
                label="Tables busy"
                value={`${busyTables.length} of ${tables.length}`}
                hint={
                  busyTables.length
                    ? `${formatCurrency(runningOnTables)} running on open tables`
                    : 'All tables free'
                }
                to="/staff"
              />
              <StatCard
                icon={Receipt}
                label="Bills today"
                value={String(billsToday.length)}
                hint={
                  billsToday.length
                    ? `Average ${formatCurrency(dineInSalesToday / billsToday.length)}`
                    : 'No dine-in bills yet'
                }
                to="/admin/dinein"
              />
              <StatCard
                icon={Clock}
                label="Waiting for the bill"
                value={String(waitingForBill)}
                hint={waitingForBill ? 'Guests asked for the bill' : 'No one waiting'}
                accent="gold"
              />
              {CUSTOMER_SITE ? (
                <StatCard
                  icon={ShoppingBag}
                  label="Online orders today"
                  value={String(onlineToday.length)}
                  hint={pendingOnline ? `${pendingOnline} to accept or prepare` : 'Nothing pending'}
                  to="/admin/orders"
                />
              ) : (
                <StatCard
                  icon={TrendingUp}
                  label="Sales, last 7 days"
                  value={formatCurrency(salesThisWeek)}
                  hint="Table and quick bills"
                  to="/admin/reports"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold">Tables now</h2>
                  <Link to="/staff" className="text-sm font-medium text-primary hover:underline">
                    Waiter screen
                  </Link>
                </div>
                {tables.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No tables yet. Add them in Settings.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {tables.map((table) => {
                      const style = TABLE_STYLE[table.status]
                      return (
                        <div key={table.id} className={cn('rounded-lg border p-3', style.tile)}>
                          <p className="text-sm font-semibold">{table.label}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <span className={cn('size-1.5 rounded-full', style.dot)} />
                            {style.label}
                          </p>
                          <p className="mt-1 text-xs font-medium tabular-nums">
                            {table.status === 2 && table.runningTotal != null
                              ? formatCurrency(table.runningTotal)
                              : ' '}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold">Today's bills</h2>
                  <Link
                    to="/admin/dinein"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    All bills
                  </Link>
                </div>
                {billsToday.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No bills yet today.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-xs text-muted-foreground">
                          <th className="pb-2 font-medium">Bill</th>
                          <th className="pb-2 font-medium">Table</th>
                          <th className="pb-2 font-medium">Time</th>
                          <th className="pb-2 font-medium">Paid by</th>
                          <th className="pb-2 text-right font-medium">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {billsToday.slice(0, 8).map((bill) => (
                          <tr key={bill.id} className="border-b last:border-0">
                            <td className="py-2 font-medium">{bill.billNumber ?? '—'}</td>
                            <td className="py-2 text-muted-foreground">{bill.tableLabel}</td>
                            <td className="py-2 text-muted-foreground">
                              {bill.closedAt ? formatTime(bill.closedAt) : '—'}
                            </td>
                            <td className="py-2 text-muted-foreground">
                              {[
                                ...new Set(
                                  bill.payments.filter((p) => p.status === 2).map((p) => p.method),
                                ),
                              ].join(' + ') ||
                                bill.paymentMethod ||
                                '—'}
                            </td>
                            <td className="py-2 text-right font-medium tabular-nums">
                              {formatCurrency(bill.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className={cn('grid grid-cols-1 gap-4', CUSTOMER_SITE && 'lg:grid-cols-2')}>
            <Card>
              <CardContent className="p-5">
                <h2 className="mb-4 text-base font-semibold">Sales, last 7 days</h2>
                <RevenueChart data={salesByDay} />
              </CardContent>
            </Card>
            {CUSTOMER_SITE && (
              <Card>
                <CardContent className="p-5">
                  <h2 className="mb-4 text-base font-semibold">Best selling online</h2>
                  <TopSellingList items={topSelling} />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Online and delivery orders: only when the customer site is on. */}
          {CUSTOMER_SITE && (
            <>
              <div className="mt-2 flex items-center justify-between">
                <h2 className="text-base font-semibold">Online and delivery orders</h2>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Users className="size-4" />
                  {customers.length} customer{customers.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardContent className="p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-base font-semibold">Recent online orders</h2>
                      <Link
                        to="/admin/orders"
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    {recentOrders.length === 0 ? (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        No orders yet.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b text-left text-xs text-muted-foreground">
                              <th className="pb-2 font-medium">Order</th>
                              <th className="pb-2 font-medium">Customer</th>
                              <th className="pb-2 font-medium">Status</th>
                              <th className="pb-2 text-right font-medium">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentOrders.map((order) => (
                              <tr key={order.id} className="border-b last:border-0">
                                <td className="py-2.5 font-medium">#{order.orderNumber}</td>
                                <td className="py-2.5 text-muted-foreground">
                                  +91 {order.shippingAddress.phoneNumber}
                                </td>
                                <td className="py-2.5">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      'border',
                                      ORDER_STATUS_META[order.status].badgeClassName,
                                    )}
                                  >
                                    {ORDER_STATUS_META[order.status].label}
                                  </Badge>
                                </td>
                                <td className="py-2.5 text-right font-medium tabular-nums">
                                  {formatCurrency(order.total)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
                      <PackageX className="size-4" />
                      Online kitchen queue
                    </h2>
                    <KitchenQueue orders={kitchenQueue} onAdvance={handleKitchenAdvance} />
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardContent className="p-5">
                    <h2 className="mb-4 text-base font-semibold">Popular combos</h2>
                    {popularCombos.length === 0 ? (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        No combo orders yet.
                      </p>
                    ) : (
                      <TopSellingList items={popularCombos} />
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-5">
                    <h2 className="mb-4 text-base font-semibold">Order timeline</h2>
                    <OrderTimeline orders={orders} />
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
