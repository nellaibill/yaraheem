import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Bike, ChefHat, Flame, Printer } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { OrderSoundButton } from '@/features/orders/OrderSoundButton'
import {
  advanceRoundStatus,
  fetchKitchenOnlineOrders,
  fetchKitchenQueue,
  markKitchenOnlineOrderReady,
  startKitchenOnlineOrder,
} from '@/lib/api/dineInApi'
import { ApiError } from '@/lib/api/client'
import { playOrderChime } from '@/lib/orderChime'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cn } from '@/lib/utils'
import type { KitchenOnlineOrderDto, KitchenRoundDto } from '@/lib/api/types'

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong — please try again.'
}

const POLL_INTERVAL_MS = 5000

type Urgency = 'normal' | 'amber' | 'red'

function urgencyFor(since: string): Urgency {
  const minutes = (Date.now() - new Date(since).getTime()) / 60000
  if (minutes >= 20) return 'red'
  if (minutes >= 10) return 'amber'
  return 'normal'
}

const URGENCY_CARD_CLASS: Record<Urgency, string> = {
  normal: '',
  amber: 'border-amber-400 bg-amber-50 dark:bg-amber-950/30',
  red: 'border-red-400 bg-red-50 dark:bg-red-950/30 animate-pulse motion-reduce:animate-none',
}

const URGENCY_TIME_CLASS: Record<Urgency, string> = {
  normal: 'text-muted-foreground',
  amber: 'text-amber-700 dark:text-amber-400 font-semibold',
  red: 'text-red-700 dark:text-red-400 font-semibold',
}

function minutesAgo(isoDate: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000))
  if (minutes === 0) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${minutes % 60} min ago`
  const days = Math.floor(minutes / 1440)
  return days === 1 ? '1 day ago' : `${days} days ago`
}

type LaneStatus = 1 | 2 | 3

interface Lane {
  status: LaneStatus
  title: string
  /** null means this lane is a display-only hand-off shelf — the waiter or rider, not the kitchen, closes it out. */
  actionLabel: string | null
  headerClass: string
}

const LANES: Lane[] = [
  { status: 1, title: 'New', actionLabel: 'Start Preparing', headerClass: 'text-foreground' },
  { status: 2, title: 'Preparing', actionLabel: 'Mark Ready', headerClass: 'text-foreground' },
  { status: 3, title: 'Ready', actionLabel: null, headerClass: 'text-primary' },
]

/** One card on the board: a table round or an online (delivery) order, in the same three lanes. */
type QueueCard =
  | { kind: 'table'; key: string; lane: LaneStatus; since: string; round: KitchenRoundDto }
  | { kind: 'online'; key: string; lane: LaneStatus; since: string; order: KitchenOnlineOrderDto }

function onlineLane(order: KitchenOnlineOrderDto): LaneStatus {
  if (order.status === 2) return 1
  return order.kitchenReadyAt ? 3 : 2
}

function toCards(rounds: KitchenRoundDto[], onlineOrders: KitchenOnlineOrderDto[]): QueueCard[] {
  const cards: QueueCard[] = [
    ...rounds
      .filter((round) => round.status >= 1 && round.status <= 3)
      .map((round) => ({ kind: 'table' as const, key: `t-${round.id}`, lane: round.status as LaneStatus, since: round.firedAt, round })),
    ...onlineOrders.map((order) => ({ kind: 'online' as const, key: `o-${order.id}`, lane: onlineLane(order), since: order.placedAt, order })),
  ]
  return cards.sort((a, b) => new Date(a.since).getTime() - new Date(b.since).getTime())
}

function cardName(card: QueueCard) {
  return card.kind === 'table' ? card.round.tableLabel : `Online #${card.order.orderNumber}`
}

export default function StaffKitchenQueuePage() {
  useDocumentTitle('Kitchen')
  const [cards, setCards] = useState<QueueCard[]>([])
  const [loading, setLoading] = useState(true)
  const [advancingKey, setAdvancingKey] = useState<string | null>(null)
  // Cards already seen in the New lane; a card not in here rings the new-order sound.
  const seenNew = useRef<Set<string> | null>(null)

  const load = useCallback((showSpinner: boolean) => {
    if (showSpinner) setLoading(true)
    Promise.allSettled([fetchKitchenQueue(), fetchKitchenOnlineOrders()])
      .then(([roundsResult, onlineResult]) => {
        if (roundsResult.status === 'rejected') {
          toast.error('Could not load kitchen queue', { description: errorMessage(roundsResult.reason) })
          return
        }
        // Online orders are optional: a restaurant without online ordering (or an older server) just has none.
        const next = toCards(roundsResult.value, onlineResult.status === 'fulfilled' ? onlineResult.value : [])
        setCards(next)

        const newCards = next.filter((card) => card.lane === 1)
        if (seenNew.current === null) {
          seenNew.current = new Set(newCards.map((card) => card.key))
          return
        }
        const fresh = newCards.filter((card) => !seenNew.current!.has(card.key))
        fresh.forEach((card) => seenNew.current!.add(card.key))
        if (fresh.length > 0) {
          playOrderChime()
          toast.info(fresh.length === 1 ? 'New order' : `${fresh.length} new orders`, {
            description: fresh.map(cardName).join(', '),
            duration: 10000,
          })
        }
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load(true)
    const interval = setInterval(() => load(false), POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [load])

  async function handleAdvance(card: QueueCard) {
    setAdvancingKey(card.key)
    try {
      if (card.kind === 'table') await advanceRoundStatus(card.round.id)
      else if (card.lane === 1) await startKitchenOnlineOrder(card.order.id)
      else await markKitchenOnlineOrderReady(card.order.id)
      load(false)
    } catch (error) {
      toast.error('Could not update the order', { description: errorMessage(error) })
    } finally {
      setAdvancingKey(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-3xl font-bold">
            <ChefHat className="size-7" />
            Kitchen Queue
          </h1>
          <p className="text-muted-foreground text-base">Table and online orders, oldest first. Updates every few seconds.</p>
        </div>
        <OrderSoundButton className="gap-1.5" />
      </div>

      {loading ? (
        <p className="text-muted-foreground py-12 text-center text-sm">Loading...</p>
      ) : cards.length === 0 ? (
        <p className="text-muted-foreground py-12 text-center text-base">Nothing to cook right now — the queue is clear.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {LANES.map((lane) => {
            const laneCards = cards.filter((card) => card.lane === lane.status)
            return (
              <div key={lane.status} className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <h2 className={cn('font-display text-lg font-semibold', lane.headerClass)}>{lane.title}</h2>
                  <span className="bg-secondary text-secondary-foreground flex size-6 items-center justify-center rounded-full text-xs font-semibold">
                    {laneCards.length}
                  </span>
                </div>

                {laneCards.length === 0 ? (
                  <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-center text-sm">Nothing here</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {laneCards.map((card) => {
                      const urgency = lane.status === 3 ? 'normal' : urgencyFor(card.since)
                      const items = card.kind === 'table' ? card.round.items : card.order.items
                      return (
                        <Card key={card.key} className={cn('transition-colors', URGENCY_CARD_CLASS[urgency])}>
                          <CardContent className="flex flex-col gap-3 p-5">
                            {card.kind === 'table' ? (
                              <>
                                <p className="font-display text-xl font-semibold">{card.round.tableLabel}</p>
                                <p className={cn('-mt-2 flex items-center gap-1.5 text-sm', URGENCY_TIME_CLASS[urgency])}>
                                  <Flame className="size-3.5" />
                                  Round {card.round.roundNumber} · fired {minutesAgo(card.round.firedAt)}
                                </p>
                              </>
                            ) : (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-display text-xl font-semibold">Online</p>
                                  <Badge variant="outline" className="gap-1 border-sky-200 bg-sky-50 text-sky-700">
                                    <Bike className="size-3.5" />
                                    Delivery
                                  </Badge>
                                </div>
                                <p className={cn('-mt-2 flex flex-wrap items-center gap-x-1.5 text-sm', URGENCY_TIME_CLASS[urgency])}>
                                  <Flame className="size-3.5" />
                                  <span>#{card.order.orderNumber}</span>
                                  <span>· {card.order.customerName}</span>
                                  <span>· placed {minutesAgo(card.order.placedAt)}</span>
                                </p>
                              </>
                            )}
                            <div className="flex flex-col gap-1 text-base">
                              {items.map((item) => (
                                <div key={item.id} className="flex justify-between gap-3">
                                  <span className="font-medium">{item.productName}</span>
                                  <span className="text-muted-foreground">×{item.quantity}</span>
                                </div>
                              ))}
                            </div>
                            {lane.actionLabel ? (
                              <div className="mt-1 flex gap-2">
                                <Button
                                  size="lg"
                                  variant="gold"
                                  className="flex-1"
                                  disabled={advancingKey === card.key}
                                  onClick={() => handleAdvance(card)}
                                >
                                  {advancingKey === card.key ? 'Updating...' : lane.actionLabel}
                                </Button>
                                {card.kind === 'online' && (
                                  <Button size="lg" variant="outline" asChild aria-label="Print kitchen ticket">
                                    <Link to={`/print/online-kot/${card.order.id}`}>
                                      <Printer className="size-4" />
                                    </Link>
                                  </Button>
                                )}
                              </div>
                            ) : (
                              <p className="text-muted-foreground mt-1 text-center text-sm">
                                {card.kind === 'table' ? 'Waiting for the waiter to pick up' : 'Waiting for the rider'}
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
