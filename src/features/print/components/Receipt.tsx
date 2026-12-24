import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { pageCss, shopOf } from '@/features/print/billPrint'
import type { BillPaperSize, BillSettingsDto } from '@/lib/api/types'

const PAPERS: { value: BillPaperSize; label: string }[] = [
  { value: '80mm', label: '80 mm' },
  { value: '58mm', label: '58 mm' },
  { value: 'A4', label: 'A4' },
]

/** Toolbar choice of paper for this print; starts at the size set in Settings. */
export function PaperPicker({
  value,
  onChange,
}: {
  value: BillPaperSize
  onChange: (paper: BillPaperSize) => void
}) {
  return (
    <div
      className="flex overflow-hidden rounded-md border bg-white text-sm"
      role="group"
      aria-label="Paper size"
    >
      {PAPERS.map((p) => (
        <button
          key={p.value}
          type="button"
          onClick={() => onChange(p.value)}
          aria-pressed={value === p.value}
          className={cn(
            'px-3 py-1.5',
            value === p.value ? 'bg-black text-white' : 'hover:bg-gray-100',
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}

/** Page rules for the chosen paper, only while this bill is on screen. */
export function PageStyle({ paper }: { paper: BillPaperSize }) {
  return <style>{pageCss(paper)}</style>
}

/**
 * A thermal roll bill. 80 mm rolls print about 72 mm wide, 58 mm rolls about 48 mm. Text is the printer's job, so
 * Tamil and other scripts print as long as Windows has the font (it does from Windows 10).
 */
export function Receipt({ paper, children }: { paper: BillPaperSize; children: ReactNode }) {
  const narrow = paper === '58mm'
  const style: CSSProperties = {
    width: narrow ? '48mm' : '72mm',
    fontSize: narrow ? '10px' : '12px',
    lineHeight: 1.35,
  }
  return (
    <div
      className="receipt mx-auto bg-white p-3 text-black shadow-lg print:m-0 print:p-0 print:shadow-none"
      style={style}
      data-paper={paper}
    >
      {children}
    </div>
  )
}

/** Logo, name, tagline, address and phone, centred, then the bill's title and copy label. */
export function ReceiptHeader({
  settings,
  title,
  registration,
}: {
  settings: BillSettingsDto
  title: string
  registration?: string[]
}) {
  const shop = shopOf(settings)
  return (
    <div className="text-center">
      {shop.logo && (
        <img src={shop.logo} alt="" className="mx-auto mb-1 max-h-16 max-w-[60%] object-contain" />
      )}
      <p className="text-[1.35em] leading-tight font-bold">{shop.name}</p>
      {shop.tagline && <p className="font-semibold">{shop.tagline}</p>}
      {shop.address && <p>{shop.address}</p>}
      {shop.phone && <p>Ph: {shop.phone}</p>}
      {registration?.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <Dash />
      <p className="font-bold tracking-wide uppercase">{title}</p>
      {settings.copyLabel && <p className="text-[0.9em]">{settings.copyLabel}</p>}
    </div>
  )
}

export function Dash() {
  return <div className="my-1 border-t border-dashed border-black" />
}

/** One left–right line of a receipt. */
export function RRow({
  left,
  right,
  bold,
  big,
  className,
}: {
  left: ReactNode
  right?: ReactNode
  bold?: boolean
  big?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex justify-between gap-2',
        bold && 'font-bold',
        big && 'text-[1.3em]',
        className,
      )}
    >
      <span className="min-w-0">{left}</span>
      {right !== undefined && <span className="shrink-0 text-right tabular-nums">{right}</span>}
    </div>
  )
}
