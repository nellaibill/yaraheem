import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useHref } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  Printer,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { fetchCategories, fetchProducts } from '@/lib/api/catalogApi'
import { fetchBillingRates, quickBill } from '@/lib/api/dineInApi'
import { ApiError } from '@/lib/api/client'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cn, formatCurrency } from '@/lib/utils'
import { quickBillTotal } from '@/lib/quickBillTotal'
import type {
  DineInBillingRatesDto,
  ProductListResponse,
  QuickBillPaymentMethod,
  TableSessionDto,
} from '@/lib/api/types'

const ALL = ''
const LOW_STOCK = 5

// Soft tile colours for dishes without a picture, picked from the name so a dish keeps its colour.
const TILE_COLOURS = [
  'bg-amber-50 text-amber-900',
  'bg-emerald-50 text-emerald-900',
  'bg-sky-50 text-sky-900',
  'bg-rose-50 text-rose-900',
  'bg-violet-50 text-violet-900',
  'bg-orange-50 text-orange-900',
  'bg-teal-50 text-teal-900',
  'bg-lime-50 text-lime-900',
]

function tileColour(name: string): string {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return TILE_COLOURS[hash % TILE_COLOURS.length]
}

const PAY_BUTTONS: { method: QuickBillPaymentMethod; icon: typeof Banknote; key: string }[] = [
  { method: 'Cash', icon: Banknote, key: 'F1' },
  { method: 'UPI', icon: Smartphone, key: 'F2' },
  { method: 'Card', icon: CreditCard, key: 'F3' },
]

interface Line {
  product: ProductListResponse
  quantity: number
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
}

/**
 * Counter billing in three taps, like a tiffin counter: tap the dishes, tap Cash / UPI / Card, hand over the bill.
 * The dishes reach the kitchen screen under the bill's token; no table is opened. Tables stay on the Tables screen.
 */
export default function StaffQuickBillPage() {
  useDocumentTitle('Quick Bill')
  const [products, setProducts] = useState<ProductListResponse[]>([])
  const [rates, setRates] = useState<DineInBillingRatesDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [lines, setLines] = useState<Line[]>([])
  const [category, setCategory] = useState(ALL)
  const [search, setSearch] = useState('')
  const [paying, setPaying] = useState<QuickBillPaymentMethod | null>(null)
  const [lastBill, setLastBill] = useState<TableSessionDto | null>(null)
  const [brokenImages, setBrokenImages] = useState<Set<string>>(() => new Set())
  const searchRef = useRef<HTMLInputElement>(null)
  const billRef = useRef<HTMLDivElement>(null)

  function load() {
    setLoading(true)
    Promise.all([
      fetchProducts(),
      fetchCategories().catch(() => []),
      fetchBillingRates().catch(() => null),
    ])
      .then(([productList, categoryList, billingRates]) => {
        // Menu order: sections as the owner ordered them, dishes by name within a section.
        const order = new Map(categoryList.map((c) => [c.id, c.displayOrder]))
        const sorted = productList
          .filter((p) => p.isPublished)
          .sort(
            (a, b) =>
              (order.get(a.categoryId) ?? 999) - (order.get(b.categoryId) ?? 999) ||
              a.categoryName.localeCompare(b.categoryName) ||
              a.name.localeCompare(b.name),
          )
        setProducts(sorted)
        setRates(billingRates)
      })
      .catch((error) =>
        toast.error('Could not load the menu', { description: errorMessage(error) }),
      )
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const categories = useMemo(
    () => Array.from(new Map(products.map((p) => [p.categoryId, p.categoryName])).entries()),
    [products],
  )

  const searchText = search.trim().toLowerCase()
  // Typing searches the whole menu, whatever category is picked: "dos" finds every dosa.
  const visible = searchText
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchText) || p.sku.toLowerCase().includes(searchText),
      )
    : category === ALL
      ? products
      : products.filter((p) => p.categoryId === category)

  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0)
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0)
  const total = quickBillTotal(subtotal, rates)
  const quantityOf = (productId: string) =>
    lines.find((l) => l.product.id === productId)?.quantity ?? 0

  function add(product: ProductListResponse) {
    if (product.stockQuantity <= 0) {
      toast.error(`${product.name} is sold out`)
      return
    }
    if (quantityOf(product.id) >= product.stockQuantity) {
      toast.error(`Only ${product.stockQuantity} ${product.name} left`)
      return
    }
    setLines((prev) =>
      prev.some((l) => l.product.id === product.id)
        ? prev.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l))
        : [...prev, { product, quantity: 1 }],
    )
  }

  function change(productId: string, delta: number) {
    setLines((prev) =>
      prev
        .map((l) => {
          if (l.product.id !== productId) return l
          const next = l.quantity + delta
          if (delta > 0 && next > l.product.stockQuantity) {
            toast.error(`Only ${l.product.stockQuantity} ${l.product.name} left`)
            return l
          }
          return { ...l, quantity: next }
        })
        .filter((l) => l.quantity > 0),
    )
  }

  async function pay(method: QuickBillPaymentMethod) {
    if (lines.length === 0 || paying) return
    setPaying(method)
    try {
      const bill = await quickBill(
        lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
        method,
      )
      // Keep the stock counts on the tiles right without reloading the menu.
      const sold = new Map(lines.map((l) => [l.product.id, l.quantity]))
      setProducts((prev) =>
        prev.map((p) =>
          sold.has(p.id) ? { ...p, stockQuantity: p.stockQuantity - sold.get(p.id)! } : p,
        ),
      )
      setLines([])
      setSearch('')
      setLastBill(bill)
    } catch (error) {
      toast.error('Bill not saved', { description: errorMessage(error) })
    } finally {
      setPaying(null)
    }
  }

  function nextCustomer() {
    setLastBill(null)
    searchRef.current?.focus()
  }

  function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && visible.length > 0) {
      event.preventDefault()
      add(visible[0])
      setSearch('')
    } else if (event.key === 'Escape') {
      setSearch('')
    }
  }

  // F1 / F2 / F3 pay by Cash / UPI / Card from anywhere on the screen.
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      const button = PAY_BUTTONS.find((b) => b.key === event.key)
      if (!button || lastBill) return
      event.preventDefault()
      void pay(button.method)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (loading) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Loading the menu…</p>
  }

  return (
    <div className="grid gap-5 pb-28 lg:grid-cols-[1fr_340px] lg:pb-0">
      {/* Dishes */}
      <section className="min-w-0">
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleSearchKey}
            placeholder="Type a dish name, Enter adds it (e.g. dosa)"
            className="h-11 pl-9 text-base"
          />
        </div>

        {!searchText && categories.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {[[ALL, 'All'] as const, ...categories].map(([id, name]) => (
              <button
                key={id || 'all'}
                type="button"
                onClick={() => setCategory(id)}
                className={cn(
                  'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                  category === id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card hover:bg-muted',
                )}
              >
                {name}
              </button>
            ))}
          </div>
        )}

        {visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {products.length === 0
              ? 'No dishes yet. Add them in Admin → Menu.'
              : 'No dish matches that.'}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {visible.map((product) => {
              const inBill = quantityOf(product.id)
              const soldOut = product.stockQuantity <= 0
              const showImage = product.thumbnailUrl && !brokenImages.has(product.id)
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => add(product)}
                  disabled={soldOut}
                  className={cn(
                    'relative flex flex-col overflow-hidden rounded-xl border bg-card text-left shadow-xs transition',
                    'hover:border-primary/50 hover:shadow-sm active:scale-[0.98] disabled:opacity-50',
                    inBill > 0 && 'border-primary ring-2 ring-primary/20',
                  )}
                >
                  <div className="aspect-[4/3] w-full shrink-0 overflow-hidden">
                    {showImage ? (
                      <img
                        src={product.thumbnailUrl!}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                        onError={() => setBrokenImages((prev) => new Set(prev).add(product.id))}
                      />
                    ) : (
                      <div
                        className={cn(
                          'flex size-full items-center justify-center px-2 text-center text-base leading-tight font-semibold',
                          tileColour(product.name),
                        )}
                      >
                        {product.name}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-0.5 p-2">
                    <span className="line-clamp-2 text-[13px] leading-snug font-medium sm:text-sm">
                      {product.name}
                    </span>
                    <span className="text-sm font-semibold text-primary">
                      {formatCurrency(product.price)}
                    </span>
                  </div>
                  {inBill > 0 && (
                    <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow">
                      {inBill}
                    </span>
                  )}
                  {soldOut ? (
                    <span className="absolute top-2 left-2 rounded bg-foreground/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
                      Sold out
                    </span>
                  ) : (
                    product.stockQuantity <= LOW_STOCK && (
                      <span className="absolute top-2 left-2 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                        {product.stockQuantity} left
                      </span>
                    )
                  )}
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* The bill */}
      <aside ref={billRef} className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border bg-card shadow-xs">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 className="font-semibold">
              Bill{' '}
              {itemCount > 0 && (
                <span className="font-normal text-muted-foreground">· {itemCount} items</span>
              )}
            </h2>
            {lines.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-muted-foreground"
                onClick={() => setLines([])}
              >
                <Trash2 className="size-3.5" />
                Clear
              </Button>
            )}
          </div>

          {lines.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              Tap a dish to add it.
            </p>
          ) : (
            <ul className="max-h-[45vh] divide-y overflow-y-auto">
              {lines.map((line) => (
                <li key={line.product.id} className="flex items-center gap-2 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{line.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(line.product.price)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      onClick={() => change(line.product.id, -1)}
                      aria-label="One less"
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <span className="w-7 text-center text-sm font-semibold">{line.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      onClick={() => change(line.product.id, 1)}
                      aria-label="One more"
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                  <span className="w-16 text-right text-sm font-semibold">
                    {formatCurrency(line.product.price * line.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-3 border-t px-4 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">
                Total
                {rates && rates.taxRatePercent > 0
                  ? rates.pricesIncludeTax
                    ? ' (GST included)'
                    : ` (+ GST ${rates.taxRatePercent}%)`
                  : ''}
              </span>
              <span className="text-2xl font-bold">{formatCurrency(total)}</span>
            </div>
            <div className="hidden grid-cols-3 gap-2 lg:grid">
              {PAY_BUTTONS.map(({ method, icon: Icon, key }) => (
                <Button
                  key={method}
                  variant={method === 'Cash' ? 'default' : 'outline'}
                  className="h-14 flex-col gap-0.5"
                  disabled={lines.length === 0 || paying !== null}
                  onClick={() => void pay(method)}
                >
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <Icon className="size-4" />
                    {paying === method ? 'Saving…' : method}
                  </span>
                  <span className="text-[10px] opacity-70">{key}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Phone: total and pay buttons always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden">
        <button
          type="button"
          className="mb-2 flex w-full items-baseline justify-between px-1"
          onClick={() => billRef.current?.scrollIntoView({ behavior: 'smooth' })}
        >
          <span className="text-sm text-muted-foreground">
            {itemCount > 0 ? `${itemCount} items · see bill` : 'No items yet'}
          </span>
          <span className="text-xl font-bold">{formatCurrency(total)}</span>
        </button>
        <div className="grid grid-cols-3 gap-2">
          {PAY_BUTTONS.map(({ method, icon: Icon }) => (
            <Button
              key={method}
              variant={method === 'Cash' ? 'default' : 'outline'}
              className="h-12 gap-1.5"
              disabled={lines.length === 0 || paying !== null}
              onClick={() => void pay(method)}
            >
              <Icon className="size-4" />
              {paying === method ? 'Saving…' : method}
            </Button>
          ))}
        </div>
      </div>

      <BillSavedDialog bill={lastBill} onNext={nextCustomer} />
    </div>
  )
}

function BillSavedDialog({ bill, onNext }: { bill: TableSessionDto | null; onNext: () => void }) {
  const billHref = useHref(`/print/dinein-bill/${bill?.id ?? ''}`)
  const kotHref = useHref(`/print/dinein-kot/${bill?.rounds[0]?.id ?? ''}`)

  return (
    <Dialog open={bill !== null} onOpenChange={(open) => !open && onNext()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader className="items-center text-center">
          <CheckCircle2 className="size-12 text-emerald-600" />
          <DialogTitle className="text-xl">Bill saved</DialogTitle>
          <DialogDescription>
            {bill?.billNumber} · {bill?.paymentMethod} · sent to the kitchen
          </DialogDescription>
        </DialogHeader>
        {bill && (
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg bg-muted/60 p-3">
              <p className="text-xs text-muted-foreground">Token</p>
              <p className="text-3xl font-bold">{bill.tokenNumber ?? '-'}</p>
            </div>
            <div className="rounded-lg bg-muted/60 p-3">
              <p className="text-xs text-muted-foreground">Amount</p>
              <p className="text-3xl font-bold">{formatCurrency(bill.total)}</p>
            </div>
          </div>
        )}
        <DialogFooter className="grid grid-cols-2 gap-2 sm:grid-cols-2">
          <Button asChild variant="outline" className="gap-1.5">
            <a href={billHref} target="_blank" rel="noreferrer">
              <Printer className="size-4" />
              Print bill
            </a>
          </Button>
          <Button asChild variant="outline" className="gap-1.5">
            <a href={kotHref} target="_blank" rel="noreferrer">
              <Printer className="size-4" />
              Print KOT
            </a>
          </Button>
          <Button autoFocus size="lg" className="col-span-2" onClick={onNext}>
            Next customer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
