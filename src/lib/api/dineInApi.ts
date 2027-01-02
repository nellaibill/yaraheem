import { staffApiGet, staffApiPost } from '@/lib/api/staffClient'
import type {
  CreateDineInPaymentResponse,
  DineInBillingRatesDto,
  DineInRoundPrintDto,
  DiningTableDto,
  KitchenOnlineOrderDto,
  KitchenRoundDto,
  QuickBillPaymentMethod,
  TableSessionDto,
} from '@/lib/api/types'

export function fetchTables(): Promise<DiningTableDto[]> {
  return staffApiGet<DiningTableDto[]>('/api/staff/dinein/tables')
}

export function markTableCleaned(tableId: string): Promise<DiningTableDto> {
  return staffApiPost<DiningTableDto>(`/api/staff/dinein/tables/${tableId}/mark-clean`)
}

export function openTableSession(tableId: string, guestCount: number): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/tables/${tableId}/sessions`, { guestCount })
}

export function fetchTableSession(sessionId: string): Promise<TableSessionDto> {
  return staffApiGet<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}`)
}

export function fireRound(sessionId: string, items: { productId: string; quantity: number }[]): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/rounds`, { items })
}

/** Counter / takeaway sale in one step: kitchen ticket, payment and GST bill. Returns the closed bill. */
export function quickBill(items: { productId: string; quantity: number }[], paymentMethod: QuickBillPaymentMethod): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>('/api/staff/dinein/quick-bill', { items, paymentMethod })
}

export function fetchBillingRates(): Promise<DineInBillingRatesDto> {
  return staffApiGet<DineInBillingRatesDto>('/api/staff/dinein/billing-rates')
}

export function cancelRound(sessionId: string, roundId: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/rounds/${roundId}/cancel`)
}

export function markRoundServed(sessionId: string, roundId: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/rounds/${roundId}/serve`)
}

export function requestBill(sessionId: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/request-bill`)
}

export function closeTableSession(sessionId: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/close`)
}

export function applySessionDiscount(sessionId: string, amount: number, reason: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/discount`, { amount, reason })
}

export function removeSessionDiscount(sessionId: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/discount/remove`)
}

export function compRoundItem(sessionId: string, roundId: string, itemId: string, reason: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/rounds/${roundId}/items/${itemId}/comp`, { reason })
}

export function uncompRoundItem(sessionId: string, roundId: string, itemId: string): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/rounds/${roundId}/items/${itemId}/uncomp`)
}

export function createDineInPayment(sessionId: string, amount: number, method: string, label?: string): Promise<CreateDineInPaymentResponse> {
  return staffApiPost<CreateDineInPaymentResponse>(`/api/staff/dinein/sessions/${sessionId}/payments`, { amount, method, label })
}

export function verifyDineInPayment(
  sessionId: string,
  paymentId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): Promise<TableSessionDto> {
  return staffApiPost<TableSessionDto>(`/api/staff/dinein/sessions/${sessionId}/payments/${paymentId}/verify`, {
    razorpayPaymentId,
    razorpaySignature,
  })
}

export function fetchDineInRoundForPrint(roundId: string): Promise<DineInRoundPrintDto> {
  return staffApiGet<DineInRoundPrintDto>(`/api/staff/dinein/rounds/${roundId}`)
}

export function fetchKitchenQueue(): Promise<KitchenRoundDto[]> {
  return staffApiGet<KitchenRoundDto[]>('/api/staff/dinein/kitchen/rounds')
}

export function advanceRoundStatus(roundId: string): Promise<KitchenRoundDto> {
  return staffApiPost<KitchenRoundDto>(`/api/staff/dinein/kitchen/rounds/${roundId}/advance`)
}

/** Accepted and cooking online orders for the kitchen screen, oldest first. */
export function fetchKitchenOnlineOrders(): Promise<KitchenOnlineOrderDto[]> {
  return staffApiGet<KitchenOnlineOrderDto[]>('/api/staff/kitchen/online-orders')
}

export function fetchKitchenOnlineOrder(orderId: string): Promise<KitchenOnlineOrderDto> {
  return staffApiGet<KitchenOnlineOrderDto>(`/api/staff/kitchen/online-orders/${orderId}`)
}

export function startKitchenOnlineOrder(orderId: string): Promise<KitchenOnlineOrderDto> {
  return staffApiPost<KitchenOnlineOrderDto>(`/api/staff/kitchen/online-orders/${orderId}/start`)
}

export function markKitchenOnlineOrderReady(orderId: string): Promise<KitchenOnlineOrderDto> {
  return staffApiPost<KitchenOnlineOrderDto>(`/api/staff/kitchen/online-orders/${orderId}/ready`)
}
