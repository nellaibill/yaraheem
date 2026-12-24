import { apiGet } from '@/lib/api/client'
import { adminApiPut } from '@/lib/api/adminClient'
import type { BillSettingsDto } from '@/lib/api/types'

export const DEFAULT_BILL_SETTINGS: BillSettingsDto = {
  shopName: null,
  tagline: null,
  address: null,
  phone: null,
  logoDataUrl: null,
  paperSize: '80mm',
  showCashier: true,
  showToken: true,
  groupByCategory: false,
  showInclusiveNote: true,
  copyLabel: null,
  footerText: null,
}

export function fetchBillSettings(): Promise<BillSettingsDto> {
  return apiGet<BillSettingsDto>('/api/settings/bill')
}

export function updateBillSettings(payload: BillSettingsDto): Promise<BillSettingsDto> {
  return adminApiPut<BillSettingsDto>('/api/admin/settings/bill', payload)
}
