import { UtensilsCrossed } from 'lucide-react'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { shopOf } from '@/features/print/billPrint'
import type { BillSettingsDto } from '@/lib/api/types'

/**
 * A4 bill header: the shop's logo and details from the bill settings. Pages that pass no settings (the KOTs) get
 * the restaurant's name, address and phone from the shared shop identity, so a KOT never says "Our Restaurant".
 */
export function PrintHeader({
  subtitle,
  settings,
  copyLabel,
}: {
  subtitle: string
  settings?: BillSettingsDto
  copyLabel?: string | null
}) {
  const identity = useShopIdentity()
  const shop = settings
    ? shopOf(settings)
    : { name: identity.name, tagline: null, address: identity.address, phone: identity.phone, logo: null }
  return (
    <div className="flex items-start justify-between border-b-2 border-black pb-4">
      <div className="flex items-center gap-3">
        {shop.logo ? (
          <img src={shop.logo} alt="" className="max-h-14 max-w-28 object-contain" />
        ) : (
          <span className="flex size-11 items-center justify-center rounded-full bg-black text-white">
            <UtensilsCrossed className="size-5" />
          </span>
        )}
        <div>
          <p className="font-display text-xl font-bold">{shop.name}</p>
          {shop.tagline && <p className="text-sm font-semibold text-gray-800">{shop.tagline}</p>}
          {shop.address && <p className="text-xs text-gray-600">{shop.address}</p>}
          {shop.phone && <p className="text-xs text-gray-600">{shop.phone}</p>}
        </div>
      </div>
      <div className="text-right">
        <p className="font-display text-lg font-bold tracking-wide uppercase">{subtitle}</p>
        {copyLabel && <p className="text-xs text-gray-600">{copyLabel}</p>}
      </div>
    </div>
  )
}
