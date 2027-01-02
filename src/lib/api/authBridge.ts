import { ApiError, CUSTOMER_SIGN_IN_NEEDED_EVENT, getApiSession } from '@/lib/api/client'

/**
 * The customer's server sign-in comes only from a correct OTP: the server returns it from
 * /api/auth/otp/verify (see AuthProvider) and the client keeps it fresh with its refresh token.
 * Pages that need the server call this first. Without a sign-in for this number the customer is
 * asked to sign in again; there is no way round the OTP.
 */
export function ensureBackendSession(mobile: string): Promise<void> {
  if (getApiSession()?.mobile === mobile) return Promise.resolve()
  window.dispatchEvent(new Event(CUSTOMER_SIGN_IN_NEEDED_EVENT))
  return Promise.reject(new ApiError('Please sign in again with your mobile number.', 401))
}
