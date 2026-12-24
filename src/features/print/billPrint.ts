import { useEffect, useState } from 'react'
import { DEFAULT_BILL_SETTINGS, fetchBillSettings } from '@/lib/api/billSettingsApi'
import { SITE } from '@/lib/constants'
import type { BillPaperSize, BillSettingsDto, DineInRoundItemDto } from '@/lib/api/types'

/** Bill settings from the server; the defaults (80 mm, this site's name) until they arrive or if they can't be loaded. */
export function useBillSettings(): { settings: BillSettingsDto; loaded: boolean } {
  const [state, setState] = useState<{ settings: BillSettingsDto; loaded: boolean }>({
    settings: DEFAULT_BILL_SETTINGS,
    loaded: false,
  })

  useEffect(() => {
    let cancelled = false
    fetchBillSettings()
      .then((settings) => !cancelled && setState({ settings, loaded: true }))
      .catch(() => !cancelled && setState({ settings: DEFAULT_BILL_SETTINGS, loaded: true }))
    return () => {
      cancelled = true
    }
  }, [])

  return state
}

/** The shop as printed: the bill settings, falling back to this site's own details. */
export function shopOf(settings: BillSettingsDto) {
  return {
    name: settings.shopName || SITE.name,
    tagline: settings.tagline,
    address: settings.address || SITE.address,
    phone: settings.phone || SITE.phone,
    logo: settings.logoDataUrl,
  }
}

/** 1,234.50: money on a thermal bill, without the rupee sign on every line. */
export const amt = (n: number) =>
  new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)

export const isThermal = (paper: BillPaperSize) => paper !== 'A4'

export interface BillLine {
  key: string
  name: string
  quantity: number
  unitPrice: number
  amount: number
  isComped: boolean
  compReason: string | null
  category: string
}

/**
 * Items as they go on a bill: the same dish at the same price from several rounds is one line ("Meals 2 × 175").
 * Comped items stay on their own line so the guest sees what was not charged.
 */
export function billLines(items: DineInRoundItemDto[]): BillLine[] {
  const lines = new Map<string, BillLine>()
  for (const item of items) {
    const key = item.isComped ? `comp-${item.id}` : `${item.productId}|${item.unitPrice}`
    const line = lines.get(key)
    if (line) {
      line.quantity += item.quantity
      line.amount += item.lineTotal
    } else {
      lines.set(key, {
        key,
        name: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: item.lineTotal,
        isComped: item.isComped,
        compReason: item.compReason,
        category: item.categoryName || 'Others',
      })
    }
  }
  return [...lines.values()]
}

/** Lines grouped by menu category, in the order each category first appears, with the charged subtotal of each. */
export function byCategory(
  lines: BillLine[],
): { category: string; lines: BillLine[]; subtotal: number }[] {
  const groups = new Map<string, BillLine[]>()
  for (const line of lines) {
    groups.set(line.category, [...(groups.get(line.category) ?? []), line])
  }
  return [...groups.entries()].map(([category, group]) => ({
    category,
    lines: group,
    subtotal: group.filter((l) => !l.isComped).reduce((s, l) => s + l.amount, 0),
  }))
}

/** CSS for the printed page: thermal rolls take the printer's own paper with no margin; A4 gets normal margins. */
export function pageCss(paper: BillPaperSize): string {
  return paper === 'A4' ? '@page { size: A4; margin: 12mm; }' : '@page { margin: 0; }'
}

/** "24/12/26 14:57", as thermal bills print it. */
export function shortDateTime(iso: string): string {
  const d = new Date(iso)
  const date = d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: '2-digit' })
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
  return `${date} ${time}`
}
