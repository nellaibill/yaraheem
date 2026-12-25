import { useEffect, useSyncExternalStore } from 'react'
import { adminApiGet } from '@/lib/api/adminClient'

/** What the server says this installation may use (Settings → Licence, the banner and the menu). */
export type Licence = {
  status: 'Development' | 'Trial' | 'TrialOver' | 'Active' | 'Expiring' | 'Grace' | 'Expired' | 'WrongMachine' | 'WrongMachineOver'
  edition: string
  editionName: string
  plan: string
  planKind?: 'one-time' | 'yearly' | null
  licenceId?: string | null
  customer?: string | null
  shop?: string | null
  town?: string | null
  issued?: string | null
  ends?: string | null
  graceEnds?: string | null
  daysLeft?: number | null
  supportUntil?: string | null
  readOnly: boolean
  readOnlyReason?: string | null
  loginsAllowed?: number | null
  loginsUsed?: number | null
  devicesAllowed?: number | null
  devicesInUse: number
  machineCode: string
  licensedMachine?: string | null
  supportPhone: string
  problem?: string | null
  banner?: { level: 'info' | 'warning' | 'error'; text: string } | null
  features: string[]
  catalogue: { key: string; name: string; plan: string; enabled: boolean }[]
}

let current: Licence | null = null
let loadedAt = 0
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

/** After adding a licence file: everyone using the licence sees the new plan at once. */
export function setLicence(licence: Licence) {
  current = licence
  loadedAt = Date.now()
  listeners.forEach((l) => l())
}

function load(force = false) {
  if (loading || (!force && current && Date.now() - loadedAt < 5 * 60_000)) return
  loading = adminApiGet<Licence>('/api/licence')
    .then(setLicence)
    .catch(() => undefined) // signed out or offline: screens keep everything on, the server still checks
    .finally(() => {
      loading = null
    })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The licence, loaded once and refreshed every few minutes while a screen uses it. */
export function useLicence(): Licence | null {
  const licence = useSyncExternalStore(subscribe, () => current)
  useEffect(() => {
    load()
    const timer = setInterval(() => load(true), 30 * 60_000)
    return () => clearInterval(timer)
  }, [])
  return licence
}

/**
 * Checks a plan feature. Until the licence has loaded everything counts as on, so a slow answer never hides a screen;
 * the server refuses anything the plan really doesn't include.
 */
export function useFeature() {
  const licence = useLicence()
  return (feature?: string) =>
    !feature || !licence || licence.features.includes(feature) || licence.catalogue.every((f) => f.key !== feature)
}

/** Plan features of the admin menu's screens (Silver / Gold / Platinum, pricing plan section 5). */
export const pathFeatures: Record<string, string> = {
  '/admin/orders': 'online-orders',
  '/admin/delivery-partners': 'online-orders',
  '/admin/coupons': 'coupons',
  '/admin/audit-log': 'activity-log',
}
