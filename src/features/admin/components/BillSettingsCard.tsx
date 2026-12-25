import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { PaperPicker } from '@/features/print/components/Receipt'
import {
  DEFAULT_BILL_SETTINGS,
  fetchBillSettings,
  updateBillSettings,
} from '@/lib/api/billSettingsApi'
import { ApiError } from '@/lib/api/client'
import { setShopSettings } from '@/hooks/useShopIdentity'
import type { BillSettingsDto } from '@/lib/api/types'

// The server takes logos up to about 300 KB; a bill logo needs far less.
const MAX_LOGO_BYTES = 290_000

const SWITCHES: {
  key: 'showCashier' | 'showToken' | 'groupByCategory' | 'showInclusiveNote'
  label: string
  hint: string
}[] = [
  { key: 'showCashier', label: 'Billed by', hint: 'Name of the staff member who made the bill' },
  {
    key: 'showToken',
    label: 'Token number',
    hint: "The table's token for the day, also on the KOT",
  },
  {
    key: 'groupByCategory',
    label: 'Group items by category',
    hint: 'e.g. Lunch, Chinese, with a sub total for each',
  },
  {
    key: 'showInclusiveNote',
    label: '"Prices include GST" line',
    hint: 'When menu prices include GST',
  },
]

/** Admin → Settings: how printed bills look. Saved separately from the storefront settings above it. */
export function BillSettingsCard() {
  const [settings, setSettings] = useState<BillSettingsDto>(DEFAULT_BILL_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchBillSettings()
      .then(setSettings)
      .catch(() => toast.error('Could not load bill settings'))
      .finally(() => setLoading(false))
  }, [])

  function update<K extends keyof BillSettingsDto>(key: K, value: BillSettingsDto[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  function pickLogo(file: File | undefined) {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Choose a PNG, JPEG or WebP picture')
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error('That picture is too large', {
        description: 'Use one under 280 KB. A bill logo prints small.',
      })
      return
    }
    const reader = new FileReader()
    reader.onload = () => update('logoDataUrl', String(reader.result))
    reader.readAsDataURL(file)
  }

  async function save() {
    setSaving(true)
    try {
      const saved = await updateBillSettings(settings)
      setSettings(saved)
      setShopSettings(saved)
      toast.success('Bill settings saved', { description: 'The next bill printed uses them.' })
    } catch (error) {
      toast.error('Could not save bill settings', {
        description:
          error instanceof ApiError ? error.message : 'Something went wrong — please try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return null

  return (
    <Card>
      <CardContent className="grid gap-4 p-5">
        <div>
          <p className="text-sm font-medium">Bills and printing</p>
          <p className="text-xs text-muted-foreground">
            What the dine-in bill and the online invoice show. GSTIN, FSSAI and the GST rate are set
            on the server.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="bill-shop">Shop name on the bill</Label>
            <Input
              id="bill-shop"
              value={settings.shopName ?? ''}
              placeholder="Your restaurant's name"
              maxLength={120}
              onChange={(e) => update('shopName', e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="bill-tagline">Second line (e.g. name in Tamil)</Label>
            <Input
              id="bill-tagline"
              value={settings.tagline ?? ''}
              maxLength={120}
              onChange={(e) => update('tagline', e.target.value)}
            />
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="bill-address">Address</Label>
            <Input
              id="bill-address"
              value={settings.address ?? ''}
              placeholder="Door no., street, town, PIN"
              maxLength={300}
              onChange={(e) => update('address', e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="bill-phone">Phone</Label>
            <Input
              id="bill-phone"
              value={settings.phone ?? ''}
              placeholder="98765 43210"
              maxLength={60}
              onChange={(e) => update('phone', e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="bill-copy">Copy label (optional)</Label>
            <Input
              id="bill-copy"
              value={settings.copyLabel ?? ''}
              placeholder="Customer Copy"
              maxLength={40}
              onChange={(e) => update('copyLabel', e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {settings.logoDataUrl ? (
            <img
              src={settings.logoDataUrl}
              alt="Logo"
              className="max-h-14 max-w-32 rounded border bg-white object-contain p-1"
            />
          ) : (
            <span className="text-xs text-muted-foreground">No logo</span>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              pickLogo(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInput.current?.click()}
          >
            {settings.logoDataUrl ? 'Change logo' : 'Add logo'}
          </Button>
          {settings.logoDataUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => update('logoDataUrl', null)}
            >
              Remove
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Label>Paper</Label>
          <PaperPicker
            value={settings.paperSize}
            onChange={(paper) => update('paperSize', paper)}
          />
          <span className="text-xs text-muted-foreground">
            Can be changed for one print on the bill screen.
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {SWITCHES.map((s) => (
            <div
              key={s.key}
              className="flex items-center justify-between gap-3 rounded-md border p-3"
            >
              <div>
                <p className="text-sm">{s.label}</p>
                <p className="text-xs text-muted-foreground">{s.hint}</p>
              </div>
              <Switch
                checked={settings[s.key]}
                onCheckedChange={(v) => update(s.key, v)}
                aria-label={s.label}
              />
            </div>
          ))}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="bill-footer">Footer</Label>
          <Textarea
            id="bill-footer"
            rows={3}
            maxLength={500}
            value={settings.footerText ?? ''}
            placeholder={`Thank you for dining with ${settings.shopName || 'us'}!`}
            onChange={(e) => update('footerText', e.target.value)}
          />
        </div>

        <Button variant="gold" className="w-fit" disabled={saving} onClick={save}>
          {saving ? 'Saving...' : 'Save bill settings'}
        </Button>
      </CardContent>
    </Card>
  )
}
