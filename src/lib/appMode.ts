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

/**
 * Where a signed-in customer lands. With the customer site on, "/" is its home page (what a customer opening the
 * restaurant's web address or app sees); staff go to /staff/login, or "Portal Login" in the site's header.
 */
export const CUSTOMER_HOME = '/'

/**
 * Reviews, offers, catering, gallery and about pages, and the home page's catering and gallery parts, show made-up
 * sample content that the owner cannot edit yet. Hidden in the restaurant's app unless VITE_SAMPLE_PAGES=true;
 * the public website demo keeps them.
 */
export const SAMPLE_PAGES = !POS_HOME || import.meta.env.VITE_SAMPLE_PAGES === 'true'
const SAMPLE_PAGE_PATHS: readonly string[] = [
  '/offers',
  '/reviews',
  '/catering',
  '/gallery',
  '/about',
]
/** True for a link to a sample page that is hidden. */
export const isHiddenSamplePage = (to: string) => !SAMPLE_PAGES && SAMPLE_PAGE_PATHS.includes(to)

/** The one sign-in page for the restaurant's people (owner, cashier, waiter, kitchen). */
export const SIGN_IN_PATH = '/staff/login'

/** The choices on the sign-in screen. A cashier and a waiter have the same rights; they start on different screens. */
export const STAFF_SEATS = [
  { value: 'Owner', label: 'Owner', start: '/admin' },
  { value: 'Cashier', label: 'Cashier', start: '/staff/quick-bill' },
  { value: 'Waiter', label: 'Waiter', start: '/staff' },
  { value: 'Kitchen', label: 'Kitchen', start: '/staff/kitchen' },
] as const

export type StaffSeat = (typeof STAFF_SEATS)[number]['value']

/** Where each role starts after signing in. */
export function staffStartPath(roles: string[]): string {
  return roles.some((r) => r === 'Admin' || r === 'Waiter') ? '/staff/quick-bill' : '/staff/kitchen'
}

/** The first screen for the role picked at sign-in, if this account has that role; else by its roles. */
export function seatStartPath(seat: StaffSeat, roles: string[]): string {
  const allowed =
    seat === 'Owner'
      ? roles.includes('Admin')
      : seat === 'Kitchen'
        ? roles.includes('Kitchen') || roles.includes('Admin')
        : roles.includes('Waiter') || roles.includes('Admin')
  return allowed
    ? (STAFF_SEATS.find((s) => s.value === seat)?.start ?? staffStartPath(roles))
    : staffStartPath(roles)
}
