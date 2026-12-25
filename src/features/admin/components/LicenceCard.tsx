import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, MinusCircle, Upload } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { adminApiPost } from '@/lib/api/adminClient'
import { ApiError } from '@/lib/api/client'
import { setLicence, useLicence, type Licence } from '@/lib/licence'

const STATUS_TEXT: Record<Licence['status'], string> = {
  Development: 'Development / demo: no licence needed',
  Trial: 'Trial',
  TrialOver: 'Trial over: read-only',
  Active: 'Active',
  Expiring: 'Ending soon',
  Grace: 'Ended: grace period',
  Expired: 'Ended: read-only',
  WrongMachine: 'For another computer',
  WrongMachineOver: 'For another computer: read-only',
}

const date = (d?: string | null) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
const used = (n?: number | null, max?: number | null) => (max == null ? `${n ?? '—'} (no limit)` : `${n ?? '—'} of ${max}`)

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b py-2 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  )
}

/** Settings → Licence: the plan, its limits and end date, this computer's code, and adding a licence file. */
export function LicenceCard() {
  const licence = useLicence()
  const fileInput = useRef<HTMLInputElement>(null)
  const [installing, setInstalling] = useState(false)

  async function install(file: File) {
    setInstalling(true)
    try {
      const next = await adminApiPost<Licence>('/api/licence', { text: await file.text() })
      setLicence(next)
      toast.success(`Licence added: ${next.plan} plan`)
    } catch (error) {
      toast.error('Licence not added', { description: error instanceof ApiError ? error.message : 'Please try again.' })
    } finally {
      setInstalling(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <Card>
      <CardContent className="grid gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Licence</p>
            <p className="text-muted-foreground text-xs">Your plan, what it includes, and this computer's code.</p>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".licence,.json,.txt"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && install(e.target.files[0])}
          />
          <Button className="shrink-0 gap-1.5" disabled={installing} onClick={() => fileInput.current?.click()}>
            <Upload className="size-4" />
            {installing ? 'Adding…' : 'Add licence file'}
          </Button>
        </div>

        {!licence ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : (
          <>
            {licence.banner && <p className="text-destructive text-sm">{licence.banner.text}</p>}
            {licence.problem && !licence.banner && <p className="text-destructive text-sm">{licence.problem}</p>}
            <div>
              <Row label="Plan">
                <span className="inline-flex flex-wrap justify-end gap-1.5">
                  <Badge>{licence.plan}</Badge>
                  <Badge variant={licence.readOnly ? 'destructive' : 'outline'}>{STATUS_TEXT[licence.status]}</Badge>
                </span>
              </Row>
              {licence.licenceId && <Row label="Licence no.">{licence.licenceId}</Row>}
              {licence.customer && (
                <Row label="Licensed to">{[licence.customer, licence.shop, licence.town].filter(Boolean).join(', ')}</Row>
              )}
              {licence.planKind && <Row label="Type">{licence.planKind === 'yearly' ? 'Yearly plan' : 'One-time licence'}</Row>}
              <Row label={licence.status === 'Trial' || licence.status === 'TrialOver' ? 'Trial ends' : 'Ends'}>
                {licence.ends ? date(licence.ends) : licence.status === 'Development' ? '—' : 'Never'}
                {licence.daysLeft != null && licence.daysLeft > 0 && ` (${licence.daysLeft} days left)`}
              </Row>
              {licence.graceEnds && <Row label="Grace period ends">{date(licence.graceEnds)}</Row>}
              {licence.supportUntil && <Row label="Support and updates until">{date(licence.supportUntil)}</Row>}
              <Row label="Staff logins">{used(licence.loginsUsed, licence.loginsAllowed)}</Row>
              <Row label="Devices signed in now">{used(licence.devicesInUse, licence.devicesAllowed)}</Row>
              <Row label="This computer's code">
                <span className="font-mono">{licence.machineCode}</span>
              </Row>
              {licence.licensedMachine && (
                <Row label="Licensed computer">{licence.licensedMachine === '*' ? 'Any computer' : licence.licensedMachine}</Row>
              )}
            </div>

            {licence.catalogue.length > 0 && (
              <div className="grid gap-1.5">
                <p className="text-sm font-medium">What your plan includes</p>
                {licence.catalogue.map((f) => (
                  <div key={f.key} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2">
                      {f.enabled ? (
                        <CheckCircle2 className="size-4 text-green-600" />
                      ) : (
                        <MinusCircle className="text-muted-foreground size-4" />
                      )}
                      {f.name}
                    </span>
                    <Badge variant="outline">{f.plan}</Badge>
                  </div>
                ))}
                <p className="text-muted-foreground text-xs">
                  Table billing, KOT, the GST bill, WhatsApp bills, the menu and the sales and GST summary are in every plan.
                </p>
              </div>
            )}

            <p className="text-muted-foreground text-xs">
              To get, renew or upgrade a licence, call {licence.supportPhone} with this computer's code. You will get a licence
              file: add it here with <b>Add licence file</b>. Your bills, reports and data always stay open, even after a plan ends.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
