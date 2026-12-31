import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { adminApiGet } from '@/lib/api/adminClient'
import { ApiError } from '@/lib/api/client'
import { rupeesAndPaise } from '@/lib/whatsapp'
import { DaySummaryWhatsApp } from './DaySummaryWhatsApp'
import { CUSTOMER_SITE } from '@/lib/appMode'

export interface SalesDay {
  date: string
  dineInBills: number
  dineInTaxable: number
  dineInTax: number
  serviceCharge: number
  dineInTotal: number
  onlineOrders: number
  onlineTaxable: number
  onlineTax: number
  onlineTotal: number
  total: number
}

export interface SalesSummary {
  from: string
  to: string
  days: SalesDay[]
  totals: SalesDay
  cgst: number
  sgst: number
  payments: { channel: string; method: string; count: number; amount: number }[]
  firstBillNumber: string | null
  lastBillNumber: string | null
  cancelledOrders: number
  cancelledValue: number
}

/** yyyy-mm-dd of a date in India time. */
const isoIndia = (d: Date) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10)

function ranges() {
  const now = new Date(Date.now() + 5.5 * 3600_000)
  const y = now.getUTCFullYear()
  const m = now.getUTCMonth()
  const today = isoIndia(new Date())
  const yesterday = isoIndia(new Date(Date.now() - 86_400_000))
  const day = (yy: number, mm: number, dd: number) =>
    new Date(Date.UTC(yy, mm, dd)).toISOString().slice(0, 10)
  return [
    { label: 'Today', from: today, to: today },
    { label: 'Yesterday', from: yesterday, to: yesterday },
    { label: 'This month', from: day(y, m, 1), to: today },
    { label: 'Last month', from: day(y, m - 1, 1), to: day(y, m, 0) },
  ]
}

const PAYMENT_LABELS: Record<string, string> = { COD: 'Cash on delivery', ONLINE: 'Online payment' }
const amount = (n: number) => rupeesAndPaise(n).replace('Rs. ', '')

function toCsv(s: SalesSummary) {
  const head = [
    'Date',
    'Dine-in bills',
    'Dine-in taxable',
    'Dine-in GST',
    'Service charge',
    'Dine-in total',
    'Online orders',
    'Online taxable',
    'Online GST',
    'Online total',
    'Total',
  ]
  const row = (d: SalesDay, label: string) =>
    [
      label,
      d.dineInBills,
      d.dineInTaxable,
      d.dineInTax,
      d.serviceCharge,
      d.dineInTotal,
      d.onlineOrders,
      d.onlineTaxable,
      d.onlineTax,
      d.onlineTotal,
      d.total,
    ].join(',')
  return [
    head.join(','),
    ...s.days.map((d) => row(d, d.date)),
    row(s.totals, 'Total'),
    '',
    `CGST,${s.cgst}`,
    `SGST,${s.sgst}`,
  ].join('\n')
}

/**
 * Day-wise sales and GST for the owner and the accountant: dine-in and online, taxable value, CGST and SGST, how the
 * money came in, and the bill numbers used. Works for one day (the day-end report) up to a year.
 */
export function SalesGstSummary() {
  const presets = ranges()
  const [from, setFrom] = useState(presets[0].from)
  const [to, setTo] = useState(presets[0].to)
  const [data, setData] = useState<SalesSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    adminApiGet<SalesSummary>('/api/admin/reports/sales-summary', { from, to })
      .then((result) => {
        if (!cancelled) {
          setData(result)
          setError(null)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : 'Could not load the summary.')
      })
    return () => {
      cancelled = true
    }
  }, [from, to])

  const download = () => {
    if (!data) return
    const url = URL.createObjectURL(new Blob([toCsv(data)], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `sales-gst-${from}-to-${to}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const t = data?.totals
  const gst = t ? t.dineInTax + t.onlineTax : 0

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Sales and GST summary</h2>
            <p className="text-xs text-muted-foreground">
              {CUSTOMER_SITE
                ? 'Dine-in bills and online orders, India time. Online prices include GST.'
                : 'Table and quick bills, India time.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {presets.map((p) => (
              <Button
                key={p.label}
                size="sm"
                variant={p.from === from && p.to === to ? 'default' : 'outline'}
                onClick={() => {
                  setFrom(p.from)
                  setTo(p.to)
                }}
              >
                {p.label}
              </Button>
            ))}
            <Input
              type="date"
              value={from}
              max={to}
              onChange={(e) => e.target.value && setFrom(e.target.value)}
              className="h-8 w-36"
              aria-label="From date"
            />
            <Input
              type="date"
              value={to}
              min={from}
              onChange={(e) => e.target.value && setTo(e.target.value)}
              className="h-8 w-36"
              aria-label="To date"
            />
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={download}
              disabled={!data || data.days.length === 0}
            >
              <Download className="size-3.5" />
              CSV
            </Button>
            <DaySummaryWhatsApp from={from} to={to} label="WhatsApp" />
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        {t && (
          <>
            <div
              className={
                CUSTOMER_SITE
                  ? 'grid grid-cols-2 gap-3 md:grid-cols-5'
                  : 'grid grid-cols-1 gap-3 sm:grid-cols-3'
              }
            >
              {(CUSTOMER_SITE
                ? [
                    ['Total sales', t.total],
                    ['Dine-in', t.dineInTotal],
                    ['Online', t.onlineTotal],
                    ['Taxable value', t.dineInTaxable + t.onlineTaxable],
                    ['GST', gst],
                  ]
                : [
                    ['Total sales', t.total],
                    ['Taxable value', t.dineInTaxable],
                    ['GST', gst],
                  ]
              ).map(([label, value]) => (
                <div key={label as string} className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="font-display text-lg font-bold whitespace-nowrap">
                    Rs. {amount(value as number)}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
              <span>
                CGST <b className="text-foreground">Rs. {amount(data.cgst)}</b> · SGST{' '}
                <b className="text-foreground">Rs. {amount(data.sgst)}</b>
              </span>
              <span>
                {t.dineInBills}{' '}
                {CUSTOMER_SITE ? 'dine-in bills' : `bill${t.dineInBills === 1 ? '' : 's'}`}
                {data.firstBillNumber ? ` (${data.firstBillNumber} to ${data.lastBillNumber})` : ''}
                {CUSTOMER_SITE && ` · ${t.onlineOrders} online orders`}
              </span>
              {t.serviceCharge > 0 && <span>Service charge Rs. {amount(t.serviceCharge)}</span>}
              {CUSTOMER_SITE && data.cancelledOrders > 0 && (
                <span>
                  {data.cancelledOrders} cancelled online orders (Rs. {amount(data.cancelledValue)})
                  left out
                </span>
              )}
            </div>

            {data.days.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {CUSTOMER_SITE ? 'No bills or orders in these dates.' : 'No bills in these dates.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm whitespace-nowrap">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 text-right font-medium">
                        {CUSTOMER_SITE ? 'Dine-in bills' : 'Bills'}
                      </th>
                      {CUSTOMER_SITE && (
                        <>
                          <th className="py-2 pr-3 text-right font-medium">Dine-in</th>
                          <th className="py-2 pr-3 text-right font-medium">Online orders</th>
                          <th className="py-2 pr-3 text-right font-medium">Online</th>
                        </>
                      )}
                      <th className="py-2 pr-3 text-right font-medium">Taxable</th>
                      <th className="py-2 pr-3 text-right font-medium">GST</th>
                      <th className="py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.days, { ...t, date: 'Total' }].map((d) => (
                      <tr
                        key={d.date}
                        className={d.date === 'Total' ? 'border-t-2 font-semibold' : 'border-b'}
                      >
                        <td className="py-2 pr-3">
                          {d.date === 'Total'
                            ? 'Total'
                            : new Date(d.date).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                weekday: 'short',
                              })}
                        </td>
                        <td className="py-2 pr-3 text-right">{d.dineInBills}</td>
                        {CUSTOMER_SITE && (
                          <>
                            <td className="py-2 pr-3 text-right">{amount(d.dineInTotal)}</td>
                            <td className="py-2 pr-3 text-right">{d.onlineOrders}</td>
                            <td className="py-2 pr-3 text-right">{amount(d.onlineTotal)}</td>
                          </>
                        )}
                        <td className="py-2 pr-3 text-right">
                          {amount(d.dineInTaxable + d.onlineTaxable)}
                        </td>
                        <td className="py-2 pr-3 text-right">
                          {amount(d.dineInTax + d.onlineTax)}
                        </td>
                        <td className="py-2 text-right">{amount(d.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {data.payments.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Money in
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.payments
                    .filter((p) => CUSTOMER_SITE || p.channel.toLowerCase() !== 'online')
                    .map((p) => (
                      <span
                        key={`${p.channel}-${p.method}`}
                        className="rounded-md bg-muted/50 px-2.5 py-1 text-xs"
                      >
                        {CUSTOMER_SITE && `${p.channel} · `}
                        {PAYMENT_LABELS[p.method] ?? p.method}: <b>Rs. {amount(p.amount)}</b> (
                        {p.count})
                      </span>
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
