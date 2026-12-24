import { useEffect, useState } from 'react'
import { Copy, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { adminApiGet } from '@/lib/api/adminClient'
import { fetchBillSettings } from '@/lib/api/billSettingsApi'
import { ApiError } from '@/lib/api/client'
import { canWhatsApp, whatsAppLink } from '@/lib/whatsapp'
import type { SalesSummary } from './SalesGstSummary'
import { summaryText, todayIndia } from '../lib/daySummary'

/** The number the summary went to last time, kept on this device. */
const OWNER_KEY = 'allbiz.daySummaryWhatsApp'
/**
 * One click for the day-end message to the owner on WhatsApp: today's figures unless a range is given. The number is
 * remembered on this device; the text can also be copied for anywhere else.
 */
/**
 * The clipboard API exists only on secure pages (https, or localhost). An installed copy is opened from other PCs
 * on the restaurant network over plain http, so fall back to the older copy command there.
 */
async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through to the older way
    }
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
  }
}

export function DaySummaryWhatsApp({
  from,
  to,
  label = 'Day summary',
}: {
  from?: string
  to?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [phone, setPhone] = useState(() => localStorage.getItem(OWNER_KEY) ?? '')

  useEffect(() => {
    if (!open) return
    let cancelled = false
    const start = from ?? todayIndia()
    Promise.all([
      adminApiGet<SalesSummary>('/api/admin/reports/sales-summary', {
        from: start,
        to: to ?? start,
      }),
      fetchBillSettings().catch(() => null),
    ])
      .then(([summary, settings]) => {
        if (cancelled) return
        setText(summaryText(summary, settings?.shopName))
        setError(null)
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : 'Could not load the summary.')
      })
    return () => {
      cancelled = true
    }
  }, [open, from, to])

  const validPhone = canWhatsApp(phone)

  return (
    <>
      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setOpen(true)}>
        <MessageCircle className="size-3.5" />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Day summary on WhatsApp</DialogTitle>
            <DialogDescription>
              Sales, GST and payments, ready to send to the owner.
            </DialogDescription>
          </DialogHeader>
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : (
            <Textarea
              readOnly
              value={text ?? 'Loading…'}
              rows={10}
              className="text-sm"
              aria-label="Summary text"
            />
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="day-summary-phone">Owner's WhatsApp number</Label>
            <Input
              id="day-summary-phone"
              inputMode="tel"
              placeholder="98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            {phone && !validPhone && (
              <p className="text-xs text-destructive">Enter a 10-digit mobile number.</p>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              className="gap-1.5"
              disabled={!text}
              onClick={() =>
                copyText(text!).then((ok) =>
                  ok ? toast.success('Copied') : toast.error('Could not copy. Select the text and copy it.'),
                )
              }
            >
              <Copy className="size-4" />
              Copy
            </Button>
            <Button asChild variant="gold" className="gap-1.5" aria-disabled={!text}>
              <a
                href={text ? whatsAppLink(validPhone ? phone : null, text) : undefined}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!text) e.preventDefault()
                  else if (validPhone) localStorage.setItem(OWNER_KEY, phone)
                }}
              >
                <MessageCircle className="size-4" />
                {validPhone ? 'Send on WhatsApp' : 'Open WhatsApp'}
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
