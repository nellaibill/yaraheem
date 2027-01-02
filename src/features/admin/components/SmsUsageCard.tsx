import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquareText } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { adminApiGet } from '@/lib/api/adminClient'
import { cn } from '@/lib/utils'

interface SmsUsage {
  sent: number
  failed: number
  notSent: number
  allowance: number
  configured: boolean
  month: string
  templates: { name: string; dltWording: string; hasTemplateId: boolean }[]
}

const TEMPLATE_LABEL: Record<string, string> = {
  Otp: 'OTP',
  OrderAccepted: 'Order accepted',
  OrderOutForDelivery: 'Out for delivery',
}

/**
 * Online ordering: SMS sent this month against the plan's allowance (OTP + two order updates; app
 * users get free notifications instead). Amber from 80%, red once the allowance is used up.
 */
export function SmsUsageCard() {
  const [usage, setUsage] = useState<SmsUsage | null>(null)

  useEffect(() => {
    let live = true
    adminApiGet<SmsUsage>('/api/admin/settings/sms-usage')
      .then((u) => live && setUsage(u))
      .catch(() => live && setUsage(null))
    return () => {
      live = false
    }
  }, [])

  if (!usage) return null

  const share = usage.allowance > 0 ? usage.sent / usage.allowance : 0
  const tone = !usage.configured ? 'border-dashed' : share >= 1 ? 'border-red-300 bg-red-50' : share >= 0.8 ? 'border-amber-300 bg-amber-50' : ''
  const barColour = share >= 1 ? 'bg-red-500' : share >= 0.8 ? 'bg-amber-500' : 'bg-primary'

  return (
    <Card className={tone}>
      <CardContent className="flex flex-col gap-2 p-4">
        <div className="flex items-center gap-2">
          <MessageSquareText className="text-primary size-5 shrink-0" />
          <p className="font-medium">SMS this month · {usage.month}</p>
        </div>

        {usage.configured ? (
          <>
            <p className="text-sm">
              <span className="font-semibold">{usage.sent.toLocaleString('en-IN')}</span> of {usage.allowance.toLocaleString('en-IN')} included SMS
              used
              {usage.failed > 0 && <span className="text-red-700"> · {usage.failed} failed</span>}
            </p>
            <div className="bg-secondary h-2 overflow-hidden rounded-full" role="progressbar" aria-valuenow={usage.sent} aria-valuemax={usage.allowance}>
              <div className={cn('h-full rounded-full', barColour)} style={{ width: `${Math.min(100, share * 100)}%` }} />
            </div>
            {share >= 1 ? (
              <p className="text-sm text-red-700">The included SMS are used up: SMS beyond the plan are charged extra.</p>
            ) : share >= 0.8 ? (
              <p className="text-sm text-amber-800">SMS running low: {(usage.allowance - usage.sent).toLocaleString('en-IN')} left this month.</p>
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            SMS is not set up yet, so OTPs and order updates are only written to the server log
            {usage.notSent > 0 ? ` (${usage.notSent} this month)` : ''}. Add the MSG91 key and the three DLT template IDs in{' '}
            <Link to="/admin/settings/integrations" className="text-primary underline">
              Integrations
            </Link>
            .
          </p>
        )}

        <details className="text-sm">
          <summary className="text-muted-foreground cursor-pointer">Texts to register on DLT</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {usage.templates.map((t) => (
              <li key={t.name}>
                <span className="font-medium">{TEMPLATE_LABEL[t.name] ?? t.name}</span>
                <span className={cn('ml-2 text-xs', t.hasTemplateId ? 'text-green-700' : 'text-muted-foreground')}>
                  {t.hasTemplateId ? 'template ID added' : 'no template ID yet'}
                </span>
                <p className="bg-secondary/60 mt-1 rounded px-2 py-1 font-mono text-xs">{t.dltWording}</p>
              </li>
            ))}
          </ul>
        </details>
      </CardContent>
    </Card>
  )
}
