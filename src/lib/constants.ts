import type { MenuSectionKey } from '@/types'
import type { RestaurantSettingsDto } from '@/lib/api/types'

/** The product. The restaurant's own name, address and phone come from Admin → Settings → Bill settings. */
export const PRODUCT = {
  name: 'AllBizERP Restaurant',
  shortName: 'AllBizERP',
} as const

/**
 * Fallbacks for the restaurant's own details, used until Bill settings are filled in.
 * Contact details stay empty so no made-up phone or address is ever shown or printed.
 */
export const SITE: {
  name: string
  shortName: string
  tagline: string
  description: string
  phone: string
  whatsapp: string
  email: string
  address: string
  hours: string
  social: { instagram: string; facebook: string }
} = {
  name: 'Our Restaurant',
  shortName: 'Our Restaurant',
  tagline: 'Fresh food, cooked to order.',
  description: 'Freshly cooked meals for dine-in, takeaway and home delivery. Order online or visit us.',
  phone: '',
  whatsapp: '',
  email: '',
  address: '',
  hours: 'Everyday · 11:00 AM – 11:00 PM',
  social: { instagram: '', facebook: '' },
}

/** Centre and radius for the mock service-area check on the checkout map (no real map is used). */
export const SERVICE_AREA = {
  centerLat: 8.7278,
  centerLng: 77.6857,
  radiusKm: 15,
  message: 'Home delivery within 15 km',
} as const

export const STORAGE_KEYS = {
  cart: 'yaraheem:cart',
  cateringInquiries: 'yaraheem:catering-inquiries',
  contactMessages: 'yaraheem:contact-messages',
  theme: 'yaraheem:theme',
  authUsers: 'yaraheem:auth:users',
  authActiveMobile: 'yaraheem:auth:active-mobile',
  authSeenWelcome: 'yaraheem:auth:seen-welcome',
  addresses: 'yaraheem:addresses',
  orders: 'yaraheem:orders',
  favorites: 'yaraheem:favorites',
  deliveryPartners: 'yaraheem:delivery-partners',
  activePartnerId: 'yaraheem:delivery:active-partner-id',
  adminUsers: 'yaraheem:admin:users',
  adminSession: 'yaraheem:admin:session',
  adminSeeded: 'yaraheem:admin:seeded',
  menuItemsOverride: 'yaraheem:menu:items',
  menuSectionsOverride: 'yaraheem:menu:sections',
  apiSession: 'yaraheem:api:session',
  adminApiSession: 'yaraheem:api:admin-session',
  adminOrderDeliveryAssignments: 'yaraheem:admin:order-delivery-assignments',
  deliveryApiSession: 'yaraheem:api:delivery-session',
  staffApiSession: 'yaraheem:api:staff-session',
} as const

/**
 * Display-only hint for the "add ₹X more for free delivery" nudge — must match the backend's
 * DeliveryPricing:FreeDeliveryThreshold (see appsettings.json), but the actual fee charged
 * always comes from the backend cart/checkout response, never from this constant.
 */
export const FREE_DELIVERY_THRESHOLD_HINT = 799

export const PAYMENT_METHOD_LABELS = {
  cash: 'Cash on Delivery',
  upi: 'UPI',
  card: 'Credit / Debit Card',
} as const

export const ORDER_STATUS_LABELS = {
  placed: 'Order Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  picked_up: 'Picked Up',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
} as const

export const ORDER_STATUS_SEQUENCE = [
  'placed',
  'accepted',
  'preparing',
  'ready',
  'picked_up',
  'out_for_delivery',
  'delivered',
] as const

// Shown while /api/settings/restaurant is still loading — matches the backend's own
// RestaurantSettingsService.Defaults() fallback, so there's no flash of different content
// once the real fetch resolves.
export const DEFAULT_RESTAURANT_SETTINGS: RestaurantSettingsDto = {
  acceptingOrders: true,
  offersEnabled: true,
  todaysSpecialKey: 'daily',
  bannerEnabled: true,
  bannerTitle: 'Weekend Treat',
  bannerDescription: '15% off every Saturday and Sunday. Use code WEEKEND15 at checkout.',
  bannerCode: 'WEEKEND15',
  minOrderValue: 199,
  deliveryRadiusKm: 12,
  openTime: '11:00',
  closeTime: '23:00',
}

export const MENU_SECTION_LABELS: Record<MenuSectionKey, string> = {
  daily: "Today's Special",
  friday: 'Friday Special',
  sunday: 'Sunday Special',
  weekend: 'Weekend Special',
  midnight: 'Late Night Menu',
  lunch: 'Lunch Menu',
  dinner: 'Dinner Menu',
  catering: 'Catering Packages',
} as const

export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Menu', to: '/menu' },
  { label: 'Offers', to: '/offers' },
  { label: 'Catering', to: '/catering' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
] as const

export const FOOTER_LINKS = [
  { label: 'Categories', to: '/categories' },
  { label: 'Search', to: '/search' },
  { label: 'Restaurant Info', to: '/restaurant-info' },
] as const

/** Staff-facing entry point — a single gated link, never a direct link to /admin or /delivery. */
export const PORTAL_LOGIN_LINK = { label: 'Portal Login', to: '/portal' } as const
