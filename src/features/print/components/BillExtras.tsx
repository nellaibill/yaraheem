import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { canWhatsApp, rupeesAndPaise, whatsAppLink } from '@/lib/whatsapp'

/**
 * Send the bill to the guest on WhatsApp. The number is typed at the counter (dine-in guests leave none) or filled in
 * from the order. Opens WhatsApp with the message ready; the cashier presses send.
 */
export function WhatsAppBill({ phone, message }: { phone?: string | null; message: string }) {
  const [number, setNumber] = useState(phone ?? '')
  const ok = canWhatsApp(number)

  return (
    <div className="flex items-center gap-2">
      <Input
        value={number}
        onChange={(e) => setNumber(e.target.value)}
        placeholder="Guest mobile no."
        inputMode="tel"
        aria-label="Guest mobile number for WhatsApp"
        className="h-9 w-40 bg-white"
      />
      <Button variant="outline" className="gap-2" disabled={!ok} asChild={ok}>
        {ok ? (
          <a href={whatsAppLink(number, message)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4" />
            WhatsApp
          </a>
        ) : (
          <span className="inline-flex items-center gap-2">
            <MessageCircle className="size-4" />
            WhatsApp
          </span>
        )}
      </Button>
    </div>
  )
}

/** GSTIN, FSSAI and SAC under the header. */
export function RegistrationLine({
  gstin,
  fssai,
  sac,
}: {
  gstin?: string | null
  fssai?: string | null
  sac?: string | null
}) {
  const parts = [
    gstin && `GSTIN: ${gstin}`,
    fssai && `FSSAI Lic. No: ${fssai}`,
    gstin && sac && `SAC: ${sac}`,
  ].filter(Boolean)
  if (parts.length === 0) return null
  return <p className="mt-2 text-xs text-gray-700">{parts.join(' · ')}</p>
}

/** Printed on every bill of supply (rule 46A / section 10 of the CGST Act). */
export function CompositionNote({ show }: { show?: boolean }) {
  if (!show) return null
  return (
    <p className="mt-3 text-center text-xs text-gray-600">
      Composition taxable person, not eligible to collect tax on supplies.
    </p>
  )
}

/** CGST and SGST rows of a tax line, half each, with paise. */
export function GstRows({
  rate,
  cgst,
  sgst,
  included,
}: {
  rate: number
  cgst: number
  sgst: number
  included?: boolean
}) {
  const half = rate / 2
  const note = included ? ' incl.' : ''
  return (
    <>
      <div className="flex justify-between">
        <span className="text-gray-600">
          CGST ({half}%){note}
        </span>
        <span>{rupeesAndPaise(cgst)}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-600">
          SGST ({half}%){note}
        </span>
        <span>{rupeesAndPaise(sgst)}</span>
      </div>
    </>
  )
}
