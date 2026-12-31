/**
 * The restaurant's own app opens on the staff sign-in: staff never need the customer site's mobile number and OTP.
 * Only the public website build (GitHub Pages, VITE_DEMO_MODE) opens on the customer ordering site.
 */
export const POS_HOME = import.meta.env.VITE_DEMO_MODE !== 'true'

/**
 * The online customer ordering site (menu, cart, checkout, mobile number + OTP sign-in).
 * Off in the restaurant's billing app: the counter bills with Quick Bill, and nobody should land on an OTP screen.
 * A restaurant that wants online orders builds with VITE_CUSTOMER_SITE=true. The public website build keeps it.
 */
export const CUSTOMER_SITE = !POS_HOME || import.meta.env.VITE_CUSTOMER_SITE === 'true'

/** Where a signed-in customer lands: the menu in the restaurant's app (where "/" is the staff sign-in). */
export const CUSTOMER_HOME = POS_HOME ? '/menu' : '/'

/** The one sign-in page for the restaurant's people (owner, cashier, waiter, kitchen). */
export const SIGN_IN_PATH = '/staff/login'

/** Where each role starts after signing in. */
export function staffStartPath(roles: string[]): string {
  return roles.some((r) => r === 'Admin' || r === 'Waiter') ? '/staff/quick-bill' : '/staff/kitchen'
}
