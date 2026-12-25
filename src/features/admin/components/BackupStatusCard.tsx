import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { adminApiGet } from '@/lib/api/adminClient'
import { cn } from '@/lib/utils'

type BackupStatus = { state: 'hidden' | 'none' | 'failed' | 'old' | 'nocopy' | 'ok'; message: string }

const looks = {
  ok: { title: 'Backup OK', tone: 'border-emerald-300 bg-emerald-50', icon: 'text-emerald-600', Icon: CheckCircle2 },
  nocopy: { title: 'Backup has no second copy', tone: 'border-amber-300 bg-amber-50', icon: 'text-amber-600', Icon: AlertTriangle },
  none: { title: 'Backups are not set up', tone: 'border-amber-300 bg-amber-50', icon: 'text-amber-600', Icon: AlertTriangle },
  old: { title: 'No recent backup', tone: 'border-red-300 bg-red-50', icon: 'text-red-600', Icon: XCircle },
  failed: { title: 'Last backup failed', tone: 'border-red-300 bg-red-50', icon: 'text-red-600', Icon: XCircle },
} as const

/**
 * The owner's "last backup" line on the dashboard, from the status that the nightly backup task leaves behind.
 * A backup that stops working shows up here the next morning, not on the day the disk fails.
 */
export function BackupStatusCard() {
  const [status, setStatus] = useState<BackupStatus | null>(null)
  useEffect(() => {
    let live = true
    adminApiGet<BackupStatus>('/api/admin/backup-status')
      .then((s) => live && setStatus(s))
      .catch(() => live && setStatus(null))
    return () => {
      live = false
    }
  }, [])
  if (!status || status.state === 'hidden') return null
  const { title, tone, icon, Icon } = looks[status.state]
  return (
    <Card className={tone}>
      <CardContent className="flex items-start gap-3 p-4">
        <Icon className={cn('mt-0.5 size-5 shrink-0', icon)} />
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-muted-foreground text-sm">{status.message}</p>
        </div>
      </CardContent>
    </Card>
  )
}
