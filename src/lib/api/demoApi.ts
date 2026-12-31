import { API_BASE_URL } from '@/lib/api/client'
import type { ApiResponse } from '@/lib/api/types'

/** The demo sign-in, the same for every role. */
export interface DemoLogin {
  username: string
  password: string
}

/**
 * The demo username and password. Only demo installs answer: a restaurant's own install has no such address (404),
 * so its sign-in page shows no demo hint.
 */
export async function fetchDemoLogin(): Promise<DemoLogin | null> {
  try {
    const response = await fetch(new URL('/api/demo/logins', API_BASE_URL), {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return null
    const body = (await response.json()) as ApiResponse<DemoLogin>
    return body.data?.username ? body.data : null
  } catch {
    return null
  }
}
