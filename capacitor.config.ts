import { existsSync } from 'node:fs'
import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Android (and later iPhone) app shell. For now the app opens the online-ordering site on the server,
 * so a menu or price change shows in the app at once with no app update.
 * Build for another address with CAP_SERVER_URL, e.g. CAP_SERVER_URL=https://orders.example.in npx cap sync android
 *
 * Order notifications need the restaurant's Firebase file at android/app/google-services.json (kept out of git)
 * when the app is built. The app then adds "EasyBillingApp Push" to its browser name, and only then does the site
 * ask for notification permission (see src/lib/push.ts); without the file the app works, with SMS instead.
 */
const serverUrl = process.env.CAP_SERVER_URL ?? 'https://shop-test.easybillingapp.com'
const withPush = existsSync('android/app/google-services.json')

const config: CapacitorConfig = {
  appId: 'com.easybillingapp.restaurant',
  appName: 'EasyBilling Restaurant',
  webDir: 'dist',
  server: { url: serverUrl, cleartext: serverUrl.startsWith('http://') },
  appendUserAgent: withPush ? 'EasyBillingApp Push' : 'EasyBillingApp',
  android: { backgroundColor: '#ffffff' },
  plugins: {
    PushNotifications: { presentationOptions: ['badge', 'sound', 'alert'] },
  },
}

export default config
