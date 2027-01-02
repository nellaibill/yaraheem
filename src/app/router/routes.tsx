import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { useStaffAuth } from '@/features/staff/hooks/useStaffAuth'
import { Layout } from '@/components/layout/Layout'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { DeliveryLayout } from '@/components/layout/DeliveryLayout'
import { StaffLayout } from '@/components/layout/StaffLayout'
import { PageLoader } from '@/components/common/PageLoader'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { RedirectIfAuthed } from '@/features/auth/components/RedirectIfAuthed'
import { CUSTOMER_SITE, SAMPLE_PAGES, SIGN_IN_PATH } from '@/lib/appMode'
import { RequireAdminAuth } from '@/features/admin/components/RequireAdminAuth'
import { RequireDeliveryAuth } from '@/features/delivery/components/RequireDeliveryAuth'
import { RequireStaffAuth } from '@/features/staff/components/RequireStaffAuth'

const HomePage = lazy(() => import('@/pages/HomePage'))
const MenuPage = lazy(() => import('@/pages/MenuPage'))
const CategoriesPage = lazy(() => import('@/pages/CategoriesPage'))
const FoodDetailsPage = lazy(() => import('@/pages/FoodDetailsPage'))
const SearchPage = lazy(() => import('@/pages/SearchPage'))
const OffersPage = lazy(() => import('@/pages/OffersPage'))
const ReviewsPage = lazy(() => import('@/pages/ReviewsPage'))
const RestaurantInfoPage = lazy(() => import('@/pages/RestaurantInfoPage'))
const CartPage = lazy(() => import('@/pages/CartPage'))
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'))
const OrderTrackingPage = lazy(() => import('@/pages/OrderTrackingPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const CateringPage = lazy(() => import('@/pages/CateringPage'))
const GalleryPage = lazy(() => import('@/pages/GalleryPage'))
const AboutPage = lazy(() => import('@/pages/AboutPage'))
const ContactPage = lazy(() => import('@/pages/ContactPage'))
const StyleGuidePage = lazy(() => import('@/pages/StyleGuidePage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const PortalSelectionPage = lazy(() => import('@/pages/PortalSelectionPage'))

const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminForgotPasswordPage = lazy(() => import('@/pages/admin/AdminForgotPasswordPage'))
const AdminResetPasswordPage = lazy(() => import('@/pages/admin/AdminResetPasswordPage'))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminMenuPage = lazy(() => import('@/pages/admin/AdminMenuPage'))
const AdminOrdersPage = lazy(() => import('@/pages/admin/AdminOrdersPage'))
const AdminCustomersPage = lazy(() => import('@/pages/admin/AdminCustomersPage'))
const AdminInquiriesPage = lazy(() => import('@/pages/admin/AdminInquiriesPage'))
const AdminDeliveryPartnersPage = lazy(() => import('@/pages/admin/AdminDeliveryPartnersPage'))
const AdminCouponsPage = lazy(() => import('@/pages/admin/AdminCouponsPage'))
const AdminReportsPage = lazy(() => import('@/pages/admin/AdminReportsPage'))
const AdminAuditLogPage = lazy(() => import('@/pages/admin/AdminAuditLogPage'))
const AdminDineInPage = lazy(() => import('@/pages/admin/AdminDineInPage'))
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'))
const AdminIntegrationSettingsPage = lazy(
  () => import('@/pages/admin/AdminIntegrationSettingsPage'),
)

const KotPage = lazy(() => import('@/pages/print/KotPage'))
const InvoicePage = lazy(() => import('@/pages/print/InvoicePage'))
const DineInKotPage = lazy(() => import('@/pages/print/DineInKotPage'))
const OnlineKotPage = lazy(() => import('@/pages/print/OnlineKotPage'))
const DineInBillPage = lazy(() => import('@/pages/print/DineInBillPage'))

const DeliveryLoginPage = lazy(() => import('@/pages/delivery/DeliveryLoginPage'))
const DeliveryDashboardPage = lazy(() => import('@/pages/delivery/DeliveryDashboardPage'))

const StaffLoginPage = lazy(() => import('@/pages/staff/StaffLoginPage'))
const StaffTablesPage = lazy(() => import('@/pages/staff/StaffTablesPage'))
const StaffTableSessionPage = lazy(() => import('@/pages/staff/StaffTableSessionPage'))
const StaffKitchenQueuePage = lazy(() => import('@/pages/staff/StaffKitchenQueuePage'))
const StaffQuickBillPage = lazy(() => import('@/pages/staff/StaffQuickBillPage'))

const ErrorPage = lazy(() => import('@/pages/ErrorPage'))

const SplashPage = lazy(() => import('@/pages/auth/SplashPage'))
const WelcomePage = lazy(() => import('@/pages/auth/WelcomePage'))
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))
const OtpPage = lazy(() => import('@/pages/auth/OtpPage'))
const AuthSuccessPage = lazy(() => import('@/pages/auth/AuthSuccessPage'))

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<PageLoader />}>{node}</Suspense>
}

// Waiter and Kitchen share one portal. A Kitchen-only account has no reason to land on the
// table grid (it would 403 — that endpoint requires the Waiter/Admin-only DineInStaff policy),
// so route it straight to the queue it can actually use.
function StaffIndexRoute() {
  const { staff } = useStaffAuth()
  const canRunFloor = staff?.roles.some((r) => r === 'Waiter' || r === 'Admin') ?? false
  if (!canRunFloor) return <Navigate to="/staff/kitchen" replace />
  return withSuspense(<StaffTablesPage />)
}

// With the customer site off, its addresses (and the mobile number + OTP screens) all go to the one sign-in page.
const CUSTOMER_SITE_PATHS = [
  '/',
  '/menu',
  '/categories',
  '/food/:id',
  '/search',
  '/offers',
  '/reviews',
  '/restaurant-info',
  '/cart',
  '/checkout',
  '/orders/:id',
  '/profile',
  '/catering',
  '/gallery',
  '/about',
  '/contact',
  '/splash',
  '/welcome',
  '/login',
  '/otp',
  '/auth-success',
  '*',
]

// Pages with made-up sample content go to the home page while SAMPLE_PAGES is off.
const samplePage = (page: React.ReactNode) =>
  SAMPLE_PAGES ? withSuspense(page) : <Navigate to="/" replace />

const customerSiteRoutes = CUSTOMER_SITE
  ? [
      {
        element: <RequireAuth />,
        children: [
          {
            path: '/',
            element: <Layout />,
            children: [
              { index: true, element: withSuspense(<HomePage />) },
              { path: 'menu', element: withSuspense(<MenuPage />) },
              { path: 'categories', element: withSuspense(<CategoriesPage />) },
              { path: 'food/:id', element: withSuspense(<FoodDetailsPage />) },
              { path: 'search', element: withSuspense(<SearchPage />) },
              { path: 'offers', element: samplePage(<OffersPage />) },
              { path: 'reviews', element: samplePage(<ReviewsPage />) },
              { path: 'restaurant-info', element: withSuspense(<RestaurantInfoPage />) },
              { path: 'cart', element: withSuspense(<CartPage />) },
              { path: 'checkout', element: withSuspense(<CheckoutPage />) },
              { path: 'orders/:id', element: withSuspense(<OrderTrackingPage />) },
              { path: 'profile', element: withSuspense(<ProfilePage />) },
              { path: 'catering', element: samplePage(<CateringPage />) },
              { path: 'gallery', element: samplePage(<GalleryPage />) },
              { path: 'about', element: samplePage(<AboutPage />) },
              { path: 'contact', element: withSuspense(<ContactPage />) },
              ...(import.meta.env.DEV
                ? [{ path: 'style-guide', element: withSuspense(<StyleGuidePage />) }]
                : []),
              { path: '*', element: withSuspense(<NotFoundPage />) },
            ],
          },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: 'splash', element: withSuspense(<SplashPage />) },
          {
            element: <RedirectIfAuthed />,
            children: [
              { path: 'welcome', element: withSuspense(<WelcomePage />) },
              { path: 'login', element: withSuspense(<LoginPage />) },
            ],
          },
          { path: 'otp', element: withSuspense(<OtpPage />) },
          { path: 'auth-success', element: withSuspense(<AuthSuccessPage />) },
        ],
      },
    ]
  : CUSTOMER_SITE_PATHS.map((path) => ({ path, element: <Navigate to={SIGN_IN_PATH} replace /> }))

// Admin pages that only fill up from the customer site: back to the dashboard when it is off.
const onlineAdminRoutes = CUSTOMER_SITE
  ? [
      { path: 'orders', element: withSuspense(<AdminOrdersPage />) },
      { path: 'customers', element: withSuspense(<AdminCustomersPage />) },
      { path: 'inquiries', element: withSuspense(<AdminInquiriesPage />) },
      { path: 'delivery-partners', element: withSuspense(<AdminDeliveryPartnersPage />) },
      { path: 'coupons', element: withSuspense(<AdminCouponsPage />) },
    ]
  : ['orders', 'customers', 'inquiries', 'delivery-partners', 'coupons'].map((path) => ({
      path,
      element: <Navigate to="/admin" replace />,
    }))

// The portal picker and the delivery partner app serve online orders only: the one sign-in page when the site is off.
const portalAndDeliveryRoutes = CUSTOMER_SITE
  ? [
      { path: '/portal', element: withSuspense(<PortalSelectionPage />) },
      { path: '/delivery/login', element: withSuspense(<DeliveryLoginPage />) },
      {
        element: <RequireDeliveryAuth />,
        children: [
          {
            path: '/delivery',
            element: <DeliveryLayout />,
            children: [{ index: true, element: withSuspense(<DeliveryDashboardPage />) }],
          },
        ],
      },
    ]
  : ['/portal', '/delivery/login', '/delivery'].map((path) => ({
      path,
      element: <Navigate to={SIGN_IN_PATH} replace />,
    }))

const router = createBrowserRouter(
  [
    {
      errorElement: withSuspense(<ErrorPage />),
      children: [
        ...customerSiteRoutes,
        ...portalAndDeliveryRoutes,
        { path: '/signin', element: <Navigate to="/staff/login" replace /> },
        // The billing app signs everyone in on one page; the email sign-in stays only for the website demo.
        {
          path: '/admin/login',
          element: CUSTOMER_SITE ? (
            withSuspense(<AdminLoginPage />)
          ) : (
            <Navigate to={SIGN_IN_PATH} replace />
          ),
        },
        { path: '/admin/forgot-password', element: withSuspense(<AdminForgotPasswordPage />) },
        { path: '/admin/reset-password', element: withSuspense(<AdminResetPasswordPage />) },
        {
          element: <RequireAdminAuth />,
          children: [
            { path: '/print/kot/:id', element: withSuspense(<KotPage />) },
            { path: '/print/invoice/:id', element: withSuspense(<InvoicePage />) },
            {
              path: '/admin',
              element: <AdminLayout />,
              children: [
                { index: true, element: withSuspense(<AdminDashboardPage />) },
                { path: 'menu', element: withSuspense(<AdminMenuPage />) },
                ...onlineAdminRoutes,
                { path: 'dinein', element: withSuspense(<AdminDineInPage />) },
                { path: 'reports', element: withSuspense(<AdminReportsPage />) },
                { path: 'audit-log', element: withSuspense(<AdminAuditLogPage />) },
                { path: 'settings', element: withSuspense(<AdminSettingsPage />) },
                {
                  path: 'settings/integrations',
                  element: withSuspense(<AdminIntegrationSettingsPage />),
                },
              ],
            },
          ],
        },
        { path: '/staff/login', element: withSuspense(<StaffLoginPage />) },
        {
          element: <RequireStaffAuth />,
          children: [
            { path: '/print/dinein-kot/:id', element: withSuspense(<DineInKotPage />) },
            { path: '/print/online-kot/:id', element: withSuspense(<OnlineKotPage />) },
            { path: '/print/dinein-bill/:id', element: withSuspense(<DineInBillPage />) },
            {
              path: '/staff',
              element: <StaffLayout />,
              children: [
                { index: true, element: <StaffIndexRoute /> },
                { path: 'quick-bill', element: withSuspense(<StaffQuickBillPage />) },
                { path: 'kitchen', element: withSuspense(<StaffKitchenQueuePage />) },
                { path: 'sessions/:id', element: withSuspense(<StaffTableSessionPage />) },
              ],
            },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
)

export function AppRouter() {
  return <RouterProvider router={router} />
}
