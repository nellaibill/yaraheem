import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { readStorage, writeStorage } from '@/lib/storage'
import { STORAGE_KEYS } from '@/lib/constants'
import { requestOtpCode, verifyOtpCode } from '@/lib/api/otpApi'
import { ApiError, CUSTOMER_SIGN_IN_NEEDED_EVENT, getApiSession, setApiSession, storeAuthResponse } from '@/lib/api/client'
import { POS_HOME } from '@/lib/appMode'
import { registerForOrderNotifications, unregisterOrderNotifications } from '@/lib/push'
import type { AuthUser } from '@/types'
import type { AuthResponse } from '@/lib/api/types'
import { AuthContext } from '@/features/auth/context/auth-context'

type UserDirectory = Record<string, AuthUser>

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserDirectory>(() => readStorage(STORAGE_KEYS.authUsers, {}))
  const [activeMobile, setActiveMobile] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.authActiveMobile, null),
  )

  const persistUsers = useCallback((next: UserDirectory) => {
    setUsers(next)
    writeStorage(STORAGE_KEYS.authUsers, next)
  }, [])

  const persistActiveMobile = useCallback((mobile: string | null) => {
    setActiveMobile(mobile)
    writeStorage(STORAGE_KEYS.authActiveMobile, mobile)
  }, [])

  const requestOtp = useCallback(async (mobile: string) => {
    try {
      const result = await requestOtpCode(mobile)
      if (result.devOnlyCode) {
        // Backend only ever populates this outside Production — real deployments never see it.
        toast.success(`Demo OTP for ${mobile}: ${result.devOnlyCode}`, {
          description: 'Demo install: no SMS is sent.',
        })
      } else {
        toast.success('OTP sent', { description: `Sent to +91 ${mobile}` })
      }
      return result.devOnlyCode
    } catch (error) {
      toast.error('Could not send OTP', {
        description: error instanceof ApiError ? error.message : 'Something went wrong — please try again.',
      })
      return null
    }
  }, [])

  const verifyOtp = useCallback(
    async (mobile: string, code: string) => {
      let verified = false
      let auth: AuthResponse | null = null
      try {
        const result = await verifyOtpCode(mobile, code)
        verified = result.verified
        auth = result.auth ?? null
      } catch (error) {
        toast.error('Could not verify OTP', {
          description: error instanceof ApiError ? error.message : 'Something went wrong — please try again.',
        })
        return false
      }

      if (!verified) return false
      if (!auth) {
        toast.error('Could not sign in', { description: 'Please try again in a moment.' })
        return false
      }
      // The server's sign-in for this number: cart, checkout and orders use it.
      storeAuthResponse(mobile, auth)
      void registerForOrderNotifications()

      const now = new Date().toISOString()
      const existing = users[mobile]
      const nextUser: AuthUser = existing
        ? { ...existing, lastLoginAt: now }
        : {
            mobile,
            name: `Guest ${mobile.slice(-4)}`,
            createdAt: now,
            lastLoginAt: now,
          }

      persistUsers({ ...users, [mobile]: nextUser })
      persistActiveMobile(mobile)
      return true
    },
    [users, persistUsers, persistActiveMobile],
  )

  const updateName = useCallback(
    (name: string) => {
      if (!activeMobile) return
      const existing = users[activeMobile]
      if (!existing) return
      persistUsers({ ...users, [activeMobile]: { ...existing, name } })
    },
    [activeMobile, users, persistUsers],
  )

  const logout = useCallback(() => {
    // Sends with the current sign-in before it is cleared below.
    void unregisterOrderNotifications()
    setApiSession(null)
    persistActiveMobile(null)
  }, [persistActiveMobile])

  // Signed in here but not on the server (an older sign-in, or it ran out): sign in again with an OTP.
  useEffect(() => {
    if (!POS_HOME) return
    const signInAgain = () => {
      if (readStorage<string | null>(STORAGE_KEYS.authActiveMobile, null) === null) return
      logout()
      toast.info('Please sign in again', { description: 'Enter your mobile number to get a new OTP.' })
    }
    if (activeMobile && getApiSession()?.mobile !== activeMobile) signInAgain()
    else if (activeMobile) void registerForOrderNotifications()
    window.addEventListener(CUSTOMER_SIGN_IN_NEEDED_EVENT, signInAgain)
    return () => window.removeEventListener(CUSTOMER_SIGN_IN_NEEDED_EVENT, signInAgain)
  }, [activeMobile, logout])

  const user = activeMobile ? (users[activeMobile] ?? null) : null

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      requestOtp,
      verifyOtp,
      updateName,
      logout,
    }),
    [user, requestOtp, verifyOtp, updateName, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
