import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { fetchAdminOrders } from '@/lib/api/adminOrdersApi'
import { playOrderChime } from '@/lib/orderChime'

const POLL_INTERVAL_MS = 15000

/** Fired on window when a new online order arrives, so an open orders list can reload. */
export const NEW_ONLINE_ORDER_EVENT = 'online-order:new'

/**
 * Owner screens: checks for new online orders waiting to be accepted, and rings with a pop-up
 * when one arrives, whichever admin page is open. Orders already waiting when the page opened
 * do not ring.
 */
export function useNewOnlineOrderAlert(enabled: boolean) {
  const navigate = useNavigate()
  const seen = useRef<Set<string> | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    const check = () => {
      fetchAdminOrders({ status: 1, pageSize: 20 })
        .then((result) => {
          if (cancelled) return
          const ids = result.items.map((order) => order.id)
          if (seen.current === null) {
            seen.current = new Set(ids)
            return
          }
          const fresh = result.items.filter((order) => !seen.current!.has(order.id))
          ids.forEach((id) => seen.current!.add(id))
          if (fresh.length === 0) return
          playOrderChime()
          window.dispatchEvent(new Event(NEW_ONLINE_ORDER_EVENT))
          toast.info(fresh.length === 1 ? 'New online order' : `${fresh.length} new online orders`, {
            description: fresh.map((order) => `#${order.orderNumber} · ${order.shippingAddress.fullName}`).join(', '),
            duration: 15000,
            action: { label: 'Open', onClick: () => navigate('/admin/orders') },
          })
        })
        .catch(() => {
          // A missed check is fine: the next one tries again.
        })
    }

    check()
    const interval = setInterval(check, POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [enabled, navigate])
}
