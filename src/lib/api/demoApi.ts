import { API_BASE_URL } from '@/lib/api/client'
import type { ApiResponse } from '@/lib/api/types'

/** One demo sign-in, for a one-tap button on the sign-in page. */
export interface DemoLogin {
  label: string
  role: string
  email: string
  password: string
}

/**
 * The demo sign-ins. Only demo installs answer: a restaurant's own install has no such address (404), so its sign-in
 * page shows no demo buttons.
 */
export async function fetchDemoLogins(): Promise<DemoLogin[]> {
  try {
    const response = await fetch(new URL('/api/demo/logins', API_BASE_URL), { headers: { Accept: 'application/json' } })
    if (!response.ok) return []
    const body = (await response.json()) as ApiResponse<DemoLogin[]>
    return Array.isArray(body.data) ? body.data : []
  } catch {
    return []
  }
}
