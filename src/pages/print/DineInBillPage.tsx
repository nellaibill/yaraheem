import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PrintHeader } from '@/features/print/components/PrintHeader'
import {
  CompositionNote,
  RegistrationLine,
  WhatsAppBill,
} from '@/features/print/components/BillExtras'
import {
  Dash,
  PageStyle,
  PaperPicker,
  Receipt,
  ReceiptHeader,
  RRow,
} from '@/features/print/components/Receipt'
import {
  amt,
  billLines,
  byCategory,
  isThermal,
  shopOf,
  shortDateTime,
  useBillSettings,
  type BillLine,
} from '@/features/print/billPrint'
import { billMessage, billTitle, rupeesAndPaise } from '@/lib/whatsapp'
import { fetchTableSession } from '@/lib/api/dineInApi'
import { cn, formatCurrency } from '@/lib/utils'
import type { BillPaperSize, BillSettingsDto, TableSessionDto } from '@/lib/api/types'

interface Row {
  label: string
  value: number
}

/** Everything the bill prints, worked out once for the thermal and the A4 layout. */
function billFigures(session: TableSessionDto, settings: BillSettingsDto) {
  const items = session.rounds.filter((r) => r.status !== 5).flatMap((r) => r.items)
  const lines = billLines(items)
  const charged = lines.filter((l) => !l.isComped)
  const composition = !!session.compositionScheme
  const inclusive = !!session.pricesIncludeTax
  const tax = session.taxAmount
  const cgst = session.cgstAmount ?? Math.round((tax / 2) * 100) / 100
  const sgst = session.sgstAmount ?? tax - cgst
  const half = session.taxRatePercent / 2
  const taxRows: Row[] =
    composition || tax === 0
      ? []
      : session.gstin
        ? [
            { label: `CGST ${half}%`, value: cgst },
            { label: `SGST ${half}%`, value: sgst },
          ]
        : [{ label: `GST ${session.taxRatePercent}%`, value: tax }]

  // GST added on top shows among the totals; GST inside the prices shows as a summary under the total, like a receipt's
  // "GST summary", so the column still adds up to what the guest pays.
  const totals: Row[] = [{ label: 'Subtotal', value: session.subtotal }]
  if (session.discountAmount > 0) {
    totals.push({
      label: `Discount${session.discountReason ? ` (${session.discountReason})` : ''}`,
      value: -session.discountAmount,
    })
  }
  if (!inclusive) totals.push(...taxRows)
  if (session.serviceChargeAmount > 0) {
    totals.push({
      label: `Service charge ${session.serviceChargePercent}%`,
      value: session.serviceChargeAmount,
    })
  }
  if (session.roundOffAmount) totals.push({ label: 'Round off', value: session.roundOffAmount })

  const taxable = session.taxableAmount ?? session.subtotal - session.discountAmount
  const gstSummary: Row[] =
    inclusive && taxRows.length > 0 ? [{ label: 'Taxable value', value: taxable }, ...taxRows] : []

  return {
    lines,
    groups: settings.groupByCategory ? byCategory(lines) : null,
    itemCount: charged.length,
    totalQty: charged.reduce((s, l) => s + l.quantity, 0),
    composition,
    inclusive,
    totals,
    gstSummary,
    paid: session.payments.filter((p) => p.status === 2),
    when: session.closedAt ?? session.openedAt,
    showToken: settings.showToken && session.tokenNumber != null,
    showBiller: settings.showCashier && !!session.billedByName,
    inclusiveNote: settings.showInclusiveNote && inclusive && tax > 0,
  }
}

type Figures = ReturnType<typeof billFigures>

export default function DineInBillPage() {
  const { id } = useParams()
  const [session, setSession] = useState<TableSessionDto | null>(null)
  const [loading, setLoading] = useState(true)
  const { settings, loaded } = useBillSettings()
  const [paperChoice, setPaperChoice] = useState<BillPaperSize | null>(null)
  const paper = paperChoice ?? settings.paperSize

  useEffect(() => {
    if (!id) return
    let cancelled = false
    fetchTableSession(id)
      .then((result) => {
        if (!cancelled) setSession(result)
      })
      .catch(() => {
        if (!cancelled) setSession(null)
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
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
        <p className="font-medium">Table session not found</p>
        <Button asChild variant="outline">
          <Link to="/staff">Back to Tables</Link>
        </Button>
      </div>
    )
  }

  const f = billFigures(session, settings)
  const shop = shopOf(settings)
  const table = /^table/i.test(session.tableLabel)
    ? session.tableLabel
    : `Table ${session.tableLabel}`
  const footer = settings.footerText || `Thank you for dining with ${shop.name}!`
  const message = billMessage({
    shop: shop.name,
    title: `${session.billNumber ? `Bill ${session.billNumber}` : 'Bill'} · ${table} · ${new Date(f.when).toLocaleDateString('en-IN')}`,
    lines: f.lines
      .filter((l) => !l.isComped)
      .map((l) => ({ name: l.name, quantity: l.quantity, amount: l.amount })),
    extras: f.totals.filter((r) => r.label !== 'Subtotal').map((r) => [r.label, r.value]),
    total: session.total,
    footer:
      f.inclusive && session.taxAmount > 0
        ? `Includes GST ${rupeesAndPaise(session.taxAmount)}. ${footer}`
        : footer,
  })

  return (
    <div className="min-h-screen bg-gray-100 py-10 print:min-h-0 print:bg-white print:py-0">
      <PageStyle paper={paper} />
      <div className="no-print mx-auto mb-4 flex max-w-xl flex-wrap items-center justify-end gap-2">
        <Button variant="outline" asChild>
          <Link to={`/staff/sessions/${session.id}`}>Back</Link>
        </Button>
        <PaperPicker value={paper} onChange={setPaperChoice} />
        <WhatsAppBill message={message} />
        <Button variant="gold" className="gap-2" onClick={() => window.print()}>
          <Printer className="size-4" />
          Print Bill
        </Button>
      </div>

      {isThermal(paper) ? (
        <ThermalBill
          session={session}
          settings={settings}
          f={f}
          paper={paper}
          footer={footer}
          table={table}
        />
      ) : (
        <PageBill session={session} settings={settings} f={f} footer={footer} />
      )}
    </div>
  )
}

function ThermalBill({
  session,
  settings,
  f,
  paper,
  footer,
  table,
}: {
  session: TableSessionDto
  settings: BillSettingsDto
  f: Figures
  paper: BillPaperSize
  footer: string
  table: string
}) {
  const narrow = paper === '58mm'
  const registration = [
    session.gstin && `GSTIN: ${session.gstin}`,
    session.fssaiLicenseNumber && `FSSAI Lic. No: ${session.fssaiLicenseNumber}`,
    session.gstin && !f.composition && session.sacCode && `SAC: ${session.sacCode}`,
  ].filter((x): x is string => !!x)

  const line = (l: BillLine) =>
    narrow ? (
      <div key={l.key}>
        <div>{l.name}</div>
        <RRow
          left={`${l.quantity} x ${amt(l.unitPrice)}`}
          right={<span className={cn(l.isComped && 'line-through')}>{amt(l.amount)}</span>}
        />
        {l.isComped && (
          <div className="text-[0.9em]">Free{l.compReason ? `: ${l.compReason}` : ''}</div>
        )}
      </div>
    ) : (
      <div key={l.key}>
        <div className="grid grid-cols-[1fr_2.2em_4.8em_5.2em] gap-1">
          <span className="min-w-0 break-words">{l.name}</span>
          <span className="text-right">{l.quantity}</span>
          <span className="text-right tabular-nums">{amt(l.unitPrice)}</span>
          <span className={cn('text-right tabular-nums', l.isComped && 'line-through')}>
            {amt(l.amount)}
          </span>
        </div>
        {l.isComped && (
          <div className="text-[0.9em]">Free{l.compReason ? `: ${l.compReason}` : ''}</div>
        )}
      </div>
    )

  return (
    <Receipt paper={paper}>
      <ReceiptHeader
        settings={settings}
        title={billTitle(session.gstin, f.composition)}
        registration={registration}
      />
      <Dash />
      <RRow left={`Bill: ${session.billNumber ?? '—'}`} right={shortDateTime(f.when)} />
      <RRow
        left={`${table} · Guests ${session.guestCount}`}
        right={f.showToken ? `Token: ${session.tokenNumber}` : undefined}
      />
      {f.showBiller && <div>Billed by: {session.billedByName}</div>}
      <Dash />
      {!narrow && (
        <div className="grid grid-cols-[1fr_2.2em_4.8em_5.2em] gap-1 font-bold">
          <span>Item</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Rate</span>
          <span className="text-right">Amount</span>
        </div>
      )}
      {!narrow && <Dash />}
      {f.groups
        ? f.groups.map((g) => (
            <div key={g.category} className="mb-1">
              <div className="font-bold underline">{g.category}</div>
              {g.lines.map(line)}
              <RRow left="" right={`Sub total: ${amt(g.subtotal)}`} className="font-semibold" />
            </div>
          ))
        : f.lines.map(line)}
      <Dash />
      <RRow left={`Items ${f.itemCount} · Qty ${f.totalQty}`} />
      {f.totals.map((r) => (
        <RRow key={r.label} left={r.label} right={amt(r.value)} />
      ))}
      <Dash />
      <RRow left="TOTAL" right={`₹ ${amt(session.total)}`} bold big />
      <Dash />
      {f.paid.map((p) => (
        <RRow key={p.id} left={`Paid by ${p.method}`} right={amt(p.amount)} />
      ))}
      {f.gstSummary.length > 0 && (
        <>
          {f.paid.length > 0 && <Dash />}
          <div className="text-center font-semibold">GST summary</div>
          {f.gstSummary.map((r) => (
            <RRow key={r.label} left={r.label} right={amt(r.value)} />
          ))}
        </>
      )}
      {f.inclusiveNote && <div className="mt-1 text-center">* Prices include GST</div>}
      {f.composition && session.gstin && (
        <div className="mt-1 text-center">
          Composition taxable person, not eligible to collect tax on supplies.
        </div>
      )}
      <Dash />
      <div className="text-center whitespace-pre-line">{footer}</div>
    </Receipt>
  )
}

function PageBill({
  session,
  settings,
  f,
  footer,
}: {
  session: TableSessionDto
  settings: BillSettingsDto
  f: Figures
  footer: string
}) {
  const row = (l: BillLine) => (
    <tr key={l.key} className="border-b border-gray-200">
      <td className="py-2.5">
        {l.name}
        {l.isComped && (
          <span className="ml-1.5 text-xs text-gray-500">
            (Comped{l.compReason ? `: ${l.compReason}` : ''})
          </span>
        )}
      </td>
      <td className="py-2.5 text-right">{l.quantity}</td>
      <td className="py-2.5 text-right">{formatCurrency(l.unitPrice)}</td>
      <td className={cn('py-2.5 text-right', l.isComped && 'text-gray-400 line-through')}>
        {formatCurrency(l.amount)}
      </td>
    </tr>
  )

  return (
    <div className="print-page mx-auto max-w-xl bg-white p-8 text-black shadow-lg print:max-w-none print:shadow-none">
      <PrintHeader
        subtitle={billTitle(session.gstin, f.composition)}
        settings={settings}
        copyLabel={settings.copyLabel}
      />
      <RegistrationLine
        gstin={session.gstin}
        fssai={session.fssaiLicenseNumber}
        sac={f.composition ? null : session.sacCode}
      />

      <div className="mt-4 flex justify-between text-sm">
        <div>
          <p>
            <span className="font-semibold">Table:</span> {session.tableLabel}
          </p>
          <p>
            <span className="font-semibold">Guests:</span> {session.guestCount}
          </p>
          {f.showToken && (
            <p>
              <span className="font-semibold">Token:</span> {session.tokenNumber}
            </p>
          )}
        </div>
        <div className="text-right">
          {session.billNumber && (
            <p>
              <span className="font-semibold">Bill No:</span> {session.billNumber}
            </p>
          )}
          <p>
            <span className="font-semibold">Date:</span> {shortDateTime(f.when)}
          </p>
          {f.showBiller && (
            <p>
              <span className="font-semibold">Billed by:</span> {session.billedByName}
            </p>
          )}
        </div>
      </div>

      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-y-2 border-black">
            <th className="py-2 text-left font-semibold">Item</th>
            <th className="py-2 text-right font-semibold">Qty</th>
            <th className="py-2 text-right font-semibold">Rate</th>
            <th className="py-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        {f.groups ? (
          f.groups.map((g) => (
            <tbody key={g.category}>
              <tr>
                <td colSpan={4} className="pt-3 pb-1 font-semibold">
                  {g.category}
                </td>
              </tr>
              {g.lines.map(row)}
              <tr>
                <td colSpan={3} className="py-1.5 text-right text-gray-600">
                  Sub total
                </td>
                <td className="py-1.5 text-right font-medium">{formatCurrency(g.subtotal)}</td>
              </tr>
            </tbody>
          ))
        ) : (
          <tbody>{f.lines.map(row)}</tbody>
        )}
      </table>

      <div className="mt-4 flex justify-between gap-6 text-sm">
        <p className="text-gray-600">
          Items {f.itemCount} · Qty {f.totalQty}
        </p>
        <div className="flex w-60 flex-col gap-1.5">
          {f.totals.map((r) => (
            <div key={r.label} className="flex justify-between">
              <span className="text-gray-600">{r.label}</span>
              <span>{rupeesAndPaise(r.value)}</span>
            </div>
          ))}
          <div className="mt-1 flex justify-between border-t-2 border-black pt-1.5 text-base font-bold">
            <span>Total</span>
            <span>{rupeesAndPaise(session.total)}</span>
          </div>
          {f.gstSummary.length > 0 && (
            <div className="mt-2 flex flex-col gap-1 border-t border-gray-200 pt-2 text-xs">
              {f.gstSummary.map((r) => (
                <div key={r.label} className="flex justify-between">
                  <span className="text-gray-600">
                    {r.label}
                    {r.label === 'Taxable value' ? '' : ' incl.'}
                  </span>
                  <span>{rupeesAndPaise(r.value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {f.paid.length > 0 && (
        <div className="mt-6 border-t border-dashed border-gray-400 pt-3 text-sm">
          <p className="mb-1 text-xs font-semibold tracking-wide text-gray-500 uppercase">
            Payment
          </p>
          {f.paid.map((payment) => (
            <div key={payment.id} className="flex justify-between text-gray-700">
              <span>
                {payment.label} — {payment.method}
              </span>
              <span>{formatCurrency(payment.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <CompositionNote show={f.composition && !!session.gstin} />

      <div className="mt-10 border-t border-dashed border-gray-400 pt-4 text-center text-xs text-gray-500">
        {f.inclusiveNote && <p>Prices include GST.</p>}
        <p className="whitespace-pre-line">{footer}</p>
      </div>
    </div>
  )
}
