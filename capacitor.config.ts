import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Android (and later iPhone) app shell. For now the app opens the online-ordering site on the server,
 * so a menu or price change shows in the app at once with no app update.
 * Build for another address with CAP_SERVER_URL, e.g. CAP_SERVER_URL=https://orders.example.in npx cap sync android
 */
const serverUrl = process.env.CAP_SERVER_URL ?? 'https://shop-test.easybillingapp.com'

const config: CapacitorConfig = {
  appId: 'com.easybillingapp.restaurant',
  appName: 'EasyBilling Restaurant',
  webDir: 'dist',
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith('http://'),
  },
  android: {
    backgroundColor: '#ffffff',
  },
}

export default config
