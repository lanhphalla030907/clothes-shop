/**
 * Every value the HTTP layer needs that is not a request or a response.
 *
 * There is exactly one place in the app that knows where the API lives; nothing
 * else reads `import.meta.env` for a URL, and no component ever concatenates a
 * base path by hand. That is what makes pointing the build at another host a
 * one-line change.
 */

/** Prefix stripped by the dev proxy in `vite.config.ts`. See that file. */
const DEV_API_PREFIX = '/api'

const rawBaseUrl: string =
  import.meta.env['VITE_API_BASE_URL']?.trim() ||
  // Same-origin by default so the browser never makes a cross-origin request
  // (the API sends no CORS headers) and no proxy is required in production.
  (import.meta.env.DEV ? DEV_API_PREFIX : '')

/** Normalised to exactly one trailing-slash-free form. */
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

/** Hard ceiling on a single request. Long enough for a cold backend, short
 * enough that a hung socket surfaces as an error state instead of a spinner
 * that never resolves.
 */
export const REQUEST_TIMEOUT_MS = 20_000

/**
 * Image uploads read the file, send it to Cloudinary and write the row, so the
 * normal request deadline is too tight. Still bounded, so a stalled upload ends
 * as an error instead of a spinner that never resolves.
 */
export const UPLOAD_TIMEOUT_MS = 60_000
export const STORE_CURRENCY = 'USD'

/** Base URL of the storefront, used to resolve next-drop button destinations
 *  into absolute URLs the backend's @IsUrl() validator accepts. Defaults to the
 *  current origin so admin and storefront stay on the same host. */
export const STOREFRONT_BASE_URL =
  import.meta.env['VITE_STOREFRONT_BASE_URL']?.trim() || ''

/** Paths, named once so a route change is a single-file edit. */
export const API = {
  login: '/auth/login',
  verifyEmail: '/auth/verify-email',
  resendVerification: '/auth/resend-verification',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
  changePassword: '/auth/change-password',
  googleLogin: '/auth/google',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
  linkGoogle: '/auth/google/link',
  identities: '/auth/identities',
  me: '/auth/me',
  register: '/users',
  products: '/products',
  newArrivals: '/products/new-arrivals',
  bestSellers: '/products/best-sellers',
  adminBestSellers: '/admin/products/best-sellers',
  categories: '/categories',
  posters: '/posters',
  collections: '/collections',
  adminProducts: '/admin/products',
  adminCategories: '/admin/categories',
  adminPosters: '/admin/posters',
  adminCollections: '/admin/collections',
  adminShippingProviders: '/admin/shipping-providers',
  shippingProviders: '/shipping/providers',
  adminCodAreas: '/admin/cod-areas',
  adminCodEligibility: '/admin/cod-eligibility',
  codAreas: '/cod-areas',
  cambodiaLocations: '/locations/cambodia',
  adminUsers: '/admin/users',
  adminOrders: '/admin/orders',
  adminPromotions: '/admin/promotions',
  adminNextDrops: '/admin/next-drops',
  nextDropsActive: '/next-drops/active',
  adminStoreSettings: '/admin/store-settings',
  publicStoreSettings: '/store-settings/public',
  deliveryManager: '/delivery/manager',
  deliveryStaff: '/delivery/staff',
  adminCodReconciliation: '/admin/cod-reconciliation',
  adminCustomers: '/admin/customers',
  adminFinance: '/admin/finance',
  adminStockAlerts: '/admin/inventory/stock-alerts',
  adminInventoryAnalytics: '/admin/inventory/analytics',
  adminPos: '/admin/pos',
  posSales: '/pos/sales',
  cashierDashboard: '/cashier/dashboard',
  cashierSales: '/cashier/sales',
  cart: '/cart',
  cartItems: '/cart/items',
  wishlist: '/wishlist',
  wishlistItems: '/wishlist/items',
  addresses: '/addresses',
  orders: '/orders',
  checkout: '/checkout',
  users: '/users',
  feedback: '/feedback',
  adminFeedback: '/admin/feedback',
  publicFeedback: '/feedback/public',
  notifications: '/notifications',
  pushSubscriptions: '/push/subscriptions',
} as const
