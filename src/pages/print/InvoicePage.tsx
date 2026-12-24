import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PrintHeader } from '@/features/print/components/PrintHeader'
import { CompositionNote, GstRows, RegistrationLine, WhatsAppBill } from '@/features/print/components/BillExtras'
import { Dash, PageStyle, PaperPicker, Receipt, ReceiptHeader, RRow } from '@/features/print/components/Receipt'
import { amt, isThermal, shopOf, shortDateTime, useBillSettings } from '@/features/print/billPrint'
import { billMessage, billTitle, rupeesAndPaise } from '@/lib/whatsapp'
import { fetchAdminOrder } from '@/lib/api/adminOrdersApi'
import { formatCurrency } from '@/lib/utils'
import type { BillPaperSize, OrderDto } from '@/lib/api/types'

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  COD: 'Cash on Delivery',
  ONLINE: 'Online Payment',
}

export default function InvoicePage() {
  const { id } = useParams()
  const [order, setOrder] = useState<OrderDto | null>(null)
  const [loading, setLoading] = useState(true)
  const { settings, loaded } = useBillSettings()
  const [paperChoice, setPaperChoice] = useState<BillPaperSize | null>(null)
  const paper = paperChoice ?? settings.paperSize

  useEffect(() => {
    if (!id) return
    let cancelled = false
    fetchAdminOrder(id)
      .then((result) => {
        if (!cancelled) setOrder(result)
      })
      .catch(() => {
        if (!cancelled) setOrder(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading || !loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
        <p className="font-medium">Order not found</p>
        <Button asChild variant="outline">
          <Link to="/admin/orders">Back to Orders</Link>
        </Button>
      </div>
    )
  }

  const address = order.shippingAddress
  const composition = !!order.compositionScheme
  const tax = order.taxAmount ?? 0
  const cgst = Math.round((tax / 2) * 100) / 100
  const shop = shopOf(settings)
  const footer = settings.footerText || `Thank you for ordering from ${shop.name}!`
  const payment = order.paymentMethod ? (PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod) : 'Not recorded'
  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0)
  const message = billMessage({
    shop: shop.name,
    title: `Order ${order.orderNumber} · ${new Date(order.createdAt).toLocaleDateString('en-IN')}`,
    lines: order.items.map((i) => ({ name: i.productName, quantity: i.quantity, amount: i.lineTotal })),
    extras: [
      ['Delivery', order.deliveryFee],
      ['Discount', -order.discountAmount],
    ],
    total: order.total,
    footer: tax > 0 ? `Includes GST ${rupeesAndPaise(tax)}. ${footer}` : footer,
  })

  if (isThermal(paper)) {
    const registration = [
      order.gstin && `GSTIN: ${order.gstin}`,
      order.fssaiLicenseNumber && `FSSAI Lic. No: ${order.fssaiLicenseNumber}`,
      order.gstin && !composition && order.sacCode && `SAC: ${order.sacCode}`,
    ].filter((x): x is string => !!x)
    const half = (order.taxRatePercent ?? 0) / 2
    return (
      <div className="min-h-screen bg-gray-100 py-10 print:min-h-0 print:bg-white print:py-0">
        <PageStyle paper={paper} />
        <InvoiceToolbar paper={paper} onPaper={setPaperChoice} phone={address.phoneNumber} message={message} />
        <Receipt paper={paper}>
          <ReceiptHeader settings={settings} title={billTitle(order.gstin, composition)} registration={registration} />
          <Dash />
          <RRow left={`Invoice: ${order.orderNumber}`} />
          <RRow left={shortDateTime(order.createdAt)} right={payment} />
          <Dash />
          <div>{address.fullName} · +91 {address.phoneNumber}</div>
          <div>
            {address.addressLine1}
            {address.addressLine2 ? `, ${address.addressLine2}` : ''}, {address.city} - {address.postalCode}
          </div>
          <Dash />
          {order.items.map((item) => (
            <div key={item.id}>
              <div>{item.productName}</div>
              <RRow left={`${item.quantity} x ${amt(item.unitPrice)}`} right={amt(item.lineTotal)} />
            </div>
          ))}
          <Dash />
          <RRow left={`Items ${order.items.length} · Qty ${totalQty}`} />
          <RRow left="Subtotal" right={amt(order.subtotal)} />
          <RRow left="Delivery" right={order.deliveryFee === 0 ? 'Free' : amt(order.deliveryFee)} />
          {order.discountAmount > 0 && (
            <RRow left={`Discount${order.couponCode ? ` (${order.couponCode})` : ''}`} right={amt(-order.discountAmount)} />
          )}
          <Dash />
          <RRow left="TOTAL" right={`₹ ${amt(order.total)}`} bold big />
          {tax > 0 && (
            <>
              <Dash />
              <div className="text-center font-semibold">GST summary</div>
              <RRow left="Taxable value" right={amt(order.total - tax)} />
              <RRow left={`CGST ${half}%`} right={amt(cgst)} />
              <RRow left={`SGST ${half}%`} right={amt(tax - cgst)} />
              {settings.showInclusiveNote && <div className="mt-1 text-center">* Prices include GST</div>}
            </>
          )}
          {composition && order.gstin && (
            <div className="mt-1 text-center">Composition taxable person, not eligible to collect tax on supplies.</div>
          )}
          <Dash />
          <div className="text-center whitespace-pre-line">{footer}</div>
        </Receipt>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 py-10 print:min-h-0 print:bg-white print:py-0">
      <PageStyle paper={paper} />
      <InvoiceToolbar paper={paper} onPaper={setPaperChoice} phone={address.phoneNumber} message={message} />

      <div className="print-page mx-auto max-w-2xl bg-white p-10 text-black shadow-lg print:max-w-none print:shadow-none">
        <PrintHeader subtitle={billTitle(order.gstin, composition)} settings={settings} copyLabel={settings.copyLabel} />
        <RegistrationLine gstin={order.gstin} fssai={order.fssaiLicenseNumber} sac={composition ? null : order.sacCode} />

        <div className="mt-6 flex justify-between text-sm">
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wide text-gray-500 uppercase">Billed To</p>
            <p className="font-medium">{address.fullName}</p>
            <p className="text-gray-600">+91 {address.phoneNumber}</p>
            <p className="max-w-52 text-gray-600">
              {address.addressLine1}
              {address.addressLine2 ? `, ${address.addressLine2}` : ''}, {address.city}, {address.state} -{' '}
              {address.postalCode}
            </p>
          </div>
          <div className="text-right">
            <p>
              <span className="font-semibold">Invoice #</span> {order.orderNumber}
            </p>
            <p>
              <span className="font-semibold">Date:</span>{' '}
              {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
            <p>
              <span className="font-semibold">Payment:</span> {payment}
            </p>
          </div>
        </div>

        <table className="mt-8 w-full border-collapse text-sm">
          <thead>
            <tr className="border-y-2 border-black">
              <th className="py-2 text-left font-semibold">Item</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Rate</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-gray-200">
                <td className="py-2.5">{item.productName}</td>
                <td className="py-2.5 text-right">{item.quantity}</td>
                <td className="py-2.5 text-right">{formatCurrency(item.unitPrice)}</td>
                <td className="py-2.5 text-right">{formatCurrency(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ml-auto flex w-56 flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Delivery Fee</span>
            <span>{order.deliveryFee === 0 ? 'Free' : formatCurrency(order.deliveryFee)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
              <span>-{formatCurrency(order.discountAmount)}</span>
            </div>
          )}
          <div className="mt-1 flex justify-between border-t-2 border-black pt-1.5 text-base font-bold">
            <span>Total</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
          {tax > 0 && (
            <div className="mt-2 flex flex-col gap-1 border-t border-gray-200 pt-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600">Taxable value</span>
                <span>{rupeesAndPaise(order.total - tax)}</span>
              </div>
              <GstRows rate={order.taxRatePercent ?? 0} cgst={cgst} sgst={tax - cgst} included />
            </div>
          )}
        </div>

        <CompositionNote show={composition && !!order.gstin} />

        <div className="mt-10 border-t border-dashed border-gray-400 pt-4 text-center text-xs text-gray-500">
          {tax > 0 && settings.showInclusiveNote && <p>Prices include GST.</p>}
          <p className="whitespace-pre-line">{footer}</p>
        </div>
      </div>
    </div>
  )
}

function InvoiceToolbar({
  paper,
  onPaper,
  phone,
  message,
}: {
  paper: BillPaperSize
  onPaper: (paper: BillPaperSize) => void
  phone: string
  message: string
}) {
  return (
    <div className="no-print mx-auto mb-4 flex max-w-2xl flex-wrap items-center justify-end gap-2">
      <Button variant="outline" asChild>
        <Link to="/admin/orders">Back</Link>
      </Button>
      <PaperPicker value={paper} onChange={onPaper} />
      <WhatsAppBill phone={phone} message={message} />
      <Button variant="gold" className="gap-2" onClick={() => window.print()}>
        <Printer className="size-4" />
        Print Invoice
      </Button>
    </div>
  )
}
