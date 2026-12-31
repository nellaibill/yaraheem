import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Lock, User, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useStaffAuth } from '@/features/staff/hooks/useStaffAuth'
import { useAdminAuth } from '@/features/admin/hooks/useAdminAuth'
import { fetchDemoLogin, type DemoLogin } from '@/lib/api/demoApi'
import { getStaffSession } from '@/lib/api/staffClient'
import { CUSTOMER_SITE, STAFF_SEATS, seatStartPath, type StaffSeat } from '@/lib/appMode'
import { PRODUCT } from '@/lib/constants'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

const SEAT_STORAGE_KEY = 'signin-seat'

function savedSeat(): StaffSeat {
  try {
    const value = localStorage.getItem(SEAT_STORAGE_KEY)
    return STAFF_SEATS.find((seat) => seat.value === value)?.value ?? 'Cashier'
  } catch {
    return 'Cashier'
  }
}

/**
 * The one sign-in for the restaurant's people: pick the role (Owner, Cashier, Waiter, Kitchen), then username and
 * password. No email, no OTP. An owner is signed in to the admin pages too, so the whole app opens with one sign-in.
 * On a demo install a hint shows the demo username and password.
 */
export default function StaffLoginPage() {
  useDocumentTitle('Sign in')
  const { signIn, isAuthenticated, staff } = useStaffAuth()
  const adminAuth = useAdminAuth()
  const { name: shopName } = useShopIdentity()
  const navigate = useNavigate()
  const [seat, setSeat] = useState<StaffSeat>(savedSeat)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [demoLogin, setDemoLogin] = useState<DemoLogin | null>(null)

  useEffect(() => {
    void fetchDemoLogin().then(setDemoLogin)
  }, [])

  if (isAuthenticated && !submitting) {
    return <Navigate to={seatStartPath(seat, staff?.roles ?? [])} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const name = username.trim()
    if (!name || !password) {
      setError('Enter your username and password')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const success = await signIn(seat, name, password)
      if (!success) {
        setError(`Wrong username or password for ${seat}`)
        return
      }
      if (seat === 'Owner') {
        // The admin pages keep their own session: sign in there too, so the owner isn't asked again.
        await adminAuth.signIn(name, password).catch(() => false)
      }
      try {
        localStorage.setItem(SEAT_STORAGE_KEY, seat)
      } catch {
        // Private mode: the choice just isn't remembered.
      }
      navigate(seatStartPath(seat, getStaffSession()?.user.roles ?? []), { replace: true })
    } catch (e) {
      // The licence refused the login or this device: its message says why and who to call.
      setError(e instanceof Error ? e.message : 'Could not sign in')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-muted/40 px-4 py-8 sm:py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <UtensilsCrossed className="size-5.5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold">{shopName || PRODUCT.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Sign in to start billing</p>
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
          <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
            <div className="grid gap-1.5">
              <Label htmlFor="staff-seat">Sign in as</Label>
              <Select value={seat} onValueChange={(value) => setSeat(value as StaffSeat)}>
                <SelectTrigger id="staff-seat" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" className="w-(--radix-select-trigger-width)">
                  {STAFF_SEATS.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="py-2.5">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="staff-username">Username</Label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="staff-username"
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="username"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-11 pl-9"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="staff-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="staff-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 pl-9"
                />
              </div>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" className="mt-1 h-11" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
            {seat === 'Owner' && (
              <Link
                to="/admin/forgot-password"
                className="text-center text-xs text-muted-foreground hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </form>

          {demoLogin && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
              <p>
                <span className="font-semibold">Demo:</span> any role, username{' '}
                <span className="font-semibold">{demoLogin.username}</span>, password{' '}
                <span className="font-semibold">{demoLogin.password}</span>
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="shrink-0 bg-white"
                onClick={() => {
                  setUsername(demoLogin.username)
                  setPassword(demoLogin.password)
                  setError('')
                }}
              >
                Fill in
              </Button>
            </div>
          )}
        </div>

        {CUSTOMER_SITE && (
          <p className="mt-6 text-center text-xs text-muted-foreground">
            Delivery partner or customer?{' '}
            <Link to="/portal" className="font-medium text-primary hover:underline">
              Other sign-ins
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
