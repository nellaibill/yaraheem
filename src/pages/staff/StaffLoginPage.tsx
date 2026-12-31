import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ChefHat, Lock, Mail, ReceiptText, Store, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useStaffAuth } from '@/features/staff/hooks/useStaffAuth'
import { useAdminAuth } from '@/features/admin/hooks/useAdminAuth'
import { getStaffSession } from '@/lib/api/staffClient'
import { fetchDemoLogins, type DemoLogin } from '@/lib/api/demoApi'
import { CUSTOMER_SITE, staffStartPath } from '@/lib/appMode'
import { PRODUCT } from '@/lib/constants'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

const DEMO_ICONS: Record<string, typeof Store> = {
  Admin: Store,
  Waiter: ReceiptText,
  Kitchen: ChefHat,
}

/**
 * The one sign-in for the restaurant's people: owner, cashier, waiter and kitchen. Email and password, no OTP.
 * An owner (Admin) is signed in to the admin pages too, so the whole app opens with one sign-in.
 * On a demo install, one-tap demo buttons sit below the form.
 */
export default function StaffLoginPage() {
  useDocumentTitle('Sign in')
  const { login, isAuthenticated, staff } = useStaffAuth()
  const adminAuth = useAdminAuth()
  const { name: shopName } = useShopIdentity()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [demoLogins, setDemoLogins] = useState<DemoLogin[]>([])

  useEffect(() => {
    void fetchDemoLogins().then(setDemoLogins)
  }, [])

  if (isAuthenticated && !submitting) {
    return <Navigate to={staffStartPath(staff?.roles ?? [])} replace />
  }

  async function signIn(signInEmail: string, signInPassword: string) {
    setSubmitting(true)
    setError('')
    try {
      const success = await login(signInEmail, signInPassword)
      if (!success) {
        setError('Email or password is incorrect')
        return
      }
      const roles = getStaffSession()?.user.roles ?? []
      if (roles.includes('Admin')) {
        // The admin pages keep their own session: sign in there too, so the owner isn't asked again.
        await adminAuth.login(signInEmail, signInPassword).catch(() => false)
      }
      navigate(staffStartPath(roles), { replace: true })
    } catch (e) {
      // The licence refused the login or this device: its message says why and who to call.
      setError(e instanceof Error ? e.message : 'Could not sign in')
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Enter your email and password')
      return
    }
    void signIn(email.trim(), password)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 py-10">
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

        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="staff-email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="staff-email"
                  type="email"
                  autoFocus
                  autoComplete="username"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 pl-9"
                />
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" size="lg" className="mt-1 h-11" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
            <Link
              to="/admin/forgot-password"
              className="text-center text-xs text-muted-foreground hover:underline"
            >
              Forgot password?
            </Link>
          </form>

          {demoLogins.length > 0 && (
            <div className="mt-6 border-t pt-5">
              <p className="mb-3 text-center text-sm font-medium">
                Try the demo: one tap, no password
              </p>
              <div className="grid gap-2">
                {demoLogins.map((demo) => {
                  const Icon = DEMO_ICONS[demo.role] ?? Store
                  return (
                    <Button
                      key={demo.email}
                      type="button"
                      variant="outline"
                      size="lg"
                      className="h-11 justify-start gap-3"
                      disabled={submitting}
                      onClick={() => void signIn(demo.email, demo.password)}
                    >
                      <Icon className="size-4.5 text-primary" />
                      {demo.label}
                    </Button>
                  )
                })}
              </div>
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
