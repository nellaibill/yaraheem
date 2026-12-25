import { AlertTriangle, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useLicence } from '@/lib/licence'

/** The warning above every admin screen: trial, plan ending, grace period, read-only, licence for another computer. */
export function LicenceBanner() {
  const licence = useLicence()
  if (!licence?.banner) return null
  const { level, text } = licence.banner
  return (
    <Alert variant={level === 'error' ? 'destructive' : level === 'warning' ? 'warning' : 'default'} className="mb-4">
      {level === 'info' ? <Info /> : <AlertTriangle />}
      <AlertDescription className="text-inherit">{text}</AlertDescription>
    </Alert>
  )
}
