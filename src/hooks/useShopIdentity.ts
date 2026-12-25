import { useEffect, useState } from 'react'
import { fetchBillSettings } from '@/lib/api/billSettingsApi'
import { SITE } from '@/lib/constants'
import type { BillSettingsDto } from '@/lib/api/types'

/**
 * The restaurant's own name and contact details, as entered in Admin → Settings → Bill settings.
 * Loaded once per page load and shared by every screen; SITE's neutral fallbacks are used until then.
 */
export interface ShopIdentity {
  name: string
  tagline: string
  address: string
  phone: string
  /** The phone as a WhatsApp number (91 + 10 digits), or '' when it is not an Indian mobile number. */
  whatsapp: string
}

let cached: BillSettingsDto | null = null
let pending: Promise<BillSettingsDto | null> | null = null
const listeners = new Set<(settings: BillSettingsDto | null) => void>()

function toIdentity(settings: BillSettingsDto | null): ShopIdentity {
  const phone = settings?.phone?.trim() || SITE.phone
  const digits = phone.replace(/\D/g, '')
  const mobile = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  return {
    name: settings?.shopName?.trim() || SITE.name,
    tagline: settings?.tagline?.trim() || SITE.tagline,
    address: settings?.address?.trim() || SITE.address,
    phone,
    whatsapp: /^[6-9]\d{9}$/.test(mobile) ? `91${mobile}` : SITE.whatsapp,
  }
}

function load(): Promise<BillSettingsDto | null> {
  if (cached) return Promise.resolve(cached)
  pending ??= fetchBillSettings()
    .then((settings) => {
      cached = settings
      return settings
    })
    .catch(() => {
      pending = null
      return null
    })
  return pending
}

/** Call after the bill settings are saved, so open screens show the new name at once. */
export function setShopSettings(settings: BillSettingsDto) {
  cached = settings
  pending = Promise.resolve(settings)
  listeners.forEach((listener) => listener(settings))
}

/** The restaurant name for page titles; the fallback until the settings have loaded. */
export function currentShopName(): string {
  return toIdentity(cached).name
}

export function useShopIdentity(): ShopIdentity {
  const [settings, setSettings] = useState<BillSettingsDto | null>(cached)

  useEffect(() => {
    let active = true
    const listener = (next: BillSettingsDto | null) => active && setSettings(next)
    listeners.add(listener)
    load().then((loaded) => active && loaded && setSettings(loaded))
    return () => {
      active = false
      listeners.delete(listener)
    }
  }, [])

  return toIdentity(settings)
}
