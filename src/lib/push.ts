/**
 * Order notifications in the Android app (free, through Firebase). Only inside the app built with the
 * restaurant's Firebase file (it adds "EasyBillingApp Push" to its browser name, see capacitor.config.ts)
 * and only when the server has Firebase set up. Everywhere else this does nothing and the customer gets
 * the two key order updates by SMS instead.
 */
import { apiGet, apiPost } from '@/lib/api/client'

const TOKEN_KEY = 'push-device-token'

function appHasPush(): boolean {
  return /EasyBillingApp Push/.test(navigator.userAgent)
}

let listenersAdded = false

/** Call after the customer signs in (and on app start when already signed in). Never throws. */
export async function registerForOrderNotifications(): Promise<void> {
  if (!appHasPush()) return
  try {
    const { Capacitor } = await import('@capacitor/core')
    if (!Capacitor.isNativePlatform()) return
    const config = await apiGet<{ pushEnabled: boolean }>('/api/notifications/config')
    if (!config.pushEnabled) return

    const { PushNotifications } = await import('@capacitor/push-notifications')
    let permission = await PushNotifications.checkPermissions()
    if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
      permission = await PushNotifications.requestPermissions()
    }
    if (permission.receive !== 'granted') return

    if (!listenersAdded) {
      listenersAdded = true
      await PushNotifications.createChannel({ id: 'orders', name: 'Order updates', importance: 5, visibility: 1, sound: 'default' })
      await PushNotifications.addListener('registration', ({ value }) => {
        localStorage.setItem(TOKEN_KEY, value)
        apiPost('/api/notifications/devices', { token: value, platform: Capacitor.getPlatform() }).catch(() => undefined)
      })
      // Tapping a notification opens that order.
      await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
        const url = (notification.data as { url?: string } | undefined)?.url
        if (url && url.startsWith('/')) window.location.assign(url)
      })
    }
    await PushNotifications.register()
  } catch {
    // Notifications are a bonus: SMS still covers the key updates.
  }
}

/** Call before the customer's server sign-in is cleared at logout, so this phone stops getting their orders. */
export async function unregisterOrderNotifications(): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) return
  localStorage.removeItem(TOKEN_KEY)
  try {
    await apiPost('/api/notifications/devices/remove', { token })
  } catch {
    // Signed out anyway; the next customer on this phone takes the token over when they sign in.
  }
}
