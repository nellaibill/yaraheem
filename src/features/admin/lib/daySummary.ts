import type { SalesSummary } from '../components/SalesGstSummary'

const PAYMENT_LABELS: Record<string, string> = { COD: 'Cash on delivery', ONLINE: 'Online payment' }

export const todayIndia = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10)
const inr = (n: number) =>
  `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)}`
/** "Thu 24 Dec 2026", as the other apps' summaries print it. */
const longDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`)
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-IN', o)
  return `${part({ weekday: 'short' })} ${d.getDate()} ${part({ month: 'short' })} ${d.getFullYear()}`
}
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** The owner's WhatsApp message: dine-in and online sales, GST, how the money came in, bill numbers used. */
export function summaryText(s: SalesSummary, shopName?: string | null) {
  const t = s.totals
  const gst = t.dineInTax + t.onlineTax
  const byMethod = new Map<string, number>()
  for (const p of s.payments) {
    const label = PAYMENT_LABELS[p.method] ?? p.method
    byMethod.set(label, (byMethod.get(label) ?? 0) + p.amount)
  }
  const methods = [...byMethod].filter(([, a]) => a !== 0).sort((a, b) => b[1] - a[1])
  return [
    ...(shopName ? [`*${shopName}*`] : []),
    s.from === s.to
      ? `Day summary, ${longDate(s.from)}`
      : `Sales summary, ${longDate(s.from)} to ${longDate(s.to)}`,
    '',
    `🍽️ Dine-in: ${plural(t.dineInBills, 'bill')}, ${inr(t.dineInTotal)}`,
    `🛵 Online: ${plural(t.onlineOrders, 'order')}, ${inr(t.onlineTotal)}`,
    `🧾 Total sales: ${inr(t.total)}`,
    gst > 0
      ? `🧮 GST: ${inr(gst)} (CGST ${inr(s.cgst)} · SGST ${inr(s.sgst)}) on ${inr(t.dineInTaxable + t.onlineTaxable)}`
      : '🧮 No GST charged',
    ...(t.serviceCharge > 0 ? [`🛎️ Service charge: ${inr(t.serviceCharge)}`] : []),
    ...(methods.length
      ? [`💰 Payments: ${methods.map(([m, a]) => `${m} ${inr(a)}`).join(' · ')}`]
      : []),
    ...(s.firstBillNumber
      ? [
          `🔢 Bills ${s.firstBillNumber}${s.lastBillNumber && s.lastBillNumber !== s.firstBillNumber ? ` to ${s.lastBillNumber}` : ''}`,
        ]
      : []),
    ...(s.cancelledOrders > 0
      ? [`❌ Cancelled online orders: ${s.cancelledOrders} (${inr(s.cancelledValue)})`]
      : []),
  ].join('\n')
}
