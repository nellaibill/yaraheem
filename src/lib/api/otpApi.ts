import { apiPostAnonymous } from '@/lib/api/client'
import type { AuthResponse } from '@/lib/api/types'

export interface RequestOtpResponse {
  devOnlyCode: string | null
}

export interface VerifyOtpResponse {
  verified: boolean
  /** The customer's server sign-in, given only when the code was right. */
  auth?: AuthResponse | null
}

export function requestOtpCode(phoneNumber: string): Promise<RequestOtpResponse> {
  return apiPostAnonymous<RequestOtpResponse>('/api/auth/otp/request', { phoneNumber })
}

export function verifyOtpCode(phoneNumber: string, code: string): Promise<VerifyOtpResponse> {
  return apiPostAnonymous<VerifyOtpResponse>('/api/auth/otp/verify', { phoneNumber, code })
}
