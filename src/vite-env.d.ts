/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_DEMO_MODE?: string
  /** "true" turns the online customer ordering site (mobile number + OTP) back on in the restaurant's app. */
  readonly VITE_CUSTOMER_SITE?: string
  readonly VITE_SAMPLE_PAGES?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
