import { adminApiGet } from '@/lib/api/adminClient'
import type { DiningTableDto, TableSessionDto } from '@/lib/api/types'

/** Most recent 200 dine-in table sessions, kept deliberately separate from fetchAdminOrders (online/delivery). */
export function fetchAdminDineInSessions(): Promise<TableSessionDto[]> {
  return adminApiGet<TableSessionDto[]>('/api/admin/dinein/sessions')
}

/** Every dining table with its status and the running total of an open table. */
export function fetchAdminTables(): Promise<DiningTableDto[]> {
  return adminApiGet<DiningTableDto[]>('/api/admin/dinein/tables')
}
