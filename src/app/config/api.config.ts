/**
 * =====================================================
 * API CONFIGURATION - CENTRAL SOURCE OF TRUTH
 * =====================================================
 * 
 * This file defines all API endpoints and configuration.
 * All HTTP calls must use these constants to ensure
 * SSR compatibility and consistent API prefix handling.
 *
 * RULES:
 * - NEVER use hardcoded URLs like '/auth/login'
 * - ALWAYS use resources defined here
 * - Paths should NOT include /api prefix (handled by ApiBaseService)
 * - Works in both CSR (browser) and SSR (server) contexts
 */

/**
 * API resource endpoints (without /api prefix)
 * ApiBaseService adds /api automatically for server-side and client-side calls
 */
export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    LOGIN: 'auth/login',
    REGISTER: 'auth/register',
    FORGOT_PASSWORD: 'auth/forgot-password',
    RESET_PASSWORD: 'auth/reset-password',
    VERIFY_EMAIL: 'auth/verify-email',
    ME: 'auth/me'
  },

  // Products
  PRODUCTS: {
    LIST: 'products',
    DETAIL: (id: number) => `products/${id}`,
    SEARCH: 'products/search',
    MY_PRODUCTS: 'products/mine',
    NEARBY: 'products/nearby',
    CREATE: 'products',
    UPDATE: (id: number) => `products/${id}`,
    DELETE: (id: number) => `products/${id}`,
    UPLOAD_IMAGE: 'images/upload'
  },

  // Cart
  CART: {
    LIST: 'cart',
    ADD: 'cart',
    REMOVE: (itemId: string) => `cart/${itemId}`,
    UPDATE_QUANTITY: (itemId: string) => `cart/${itemId}/quantity`,
    CLEAR: 'cart'
  },

  // Orders
  ORDERS: {
    LIST: 'orders',
    CREATE: 'orders',
    CREATE_SINGLE: 'orders/single',
    CREATE_WITH_ITEMS: 'orders',
    CHECKOUT: 'orders/checkout',
    DETAIL: (id: number) => `orders/${id}`,
    CANCEL: (id: number) => `orders/${id}/cancel`
  },

  // Bookings
  BOOKINGS: {
    LIST: 'bookings',
    CREATE: 'bookings',
    PRODUCT_BOOKINGS: (productId: number) => `bookings/product/${productId}`,
    USER_BOOKINGS: 'bookings/user',
    MY_REQUESTS: 'bookings/my-requests',
    MY_PRODUCTS: 'bookings/my-products',
    APPROVE: (bookingId: number) => `bookings/${bookingId}/approve`,
    REJECT: (bookingId: number) => `bookings/${bookingId}/reject`,
    CANCEL: (bookingId: number) => `bookings/${bookingId}/cancel`
  },

  // Users
  USERS: {
    GET_BY_EMAIL: (email: string) => `users/by-email/${email}`,
    ME: 'users/me',
    CHANGE_PASSWORD: 'users/change-password',
    STATS: 'users/stats',
    UPDATE_PROFILE: 'users/profile',
    UPLOAD_PROFILE_IMAGE: 'users/upload-profile-image'
  },

  // Wishlist
  WISHLIST: {
    LIST: 'wishlist',
    ADD: 'wishlist/add',
    REMOVE: (productId: number) => `wishlist/remove/${productId}`,
    CHECK: (productId: number) => `wishlist/check/${productId}`
  },

  // Reviews
  REVIEWS: {
    CREATE: 'reviews',
    PRODUCT_REVIEWS: (productId: number) => `reviews/product/${productId}`
  },

  // Notifications
  NOTIFICATIONS: {
    LIST: 'notifications',
    USER_NOTIFICATIONS: 'notifications/user',
    USER_ID_NOTIFICATIONS: (userId: number) => `notifications/user/${userId}`,
    CLEAR: 'notifications/clear',
    CREATE: 'notifications'
  },

  // Chat
  CHAT: {
    MESSAGE: 'chat/message',
    ROOM_MESSAGES: (roomId: number) => `chat/room/${roomId}`,
    ROOMS: 'chat/rooms',
    CREATE_ROOM: 'chat/room',
    USERS: 'chat/user',
    CREATE_OR_GET: 'chat/create-or-get'
  },

  // Support
  SUPPORT: {
    CREATE: 'support'
  },

  // Admin
  ADMIN: {
    SUMMARY: 'admin/summary',
    REPORTED_PRODUCTS: 'admin/reported-products',
    REVIEWS: 'admin/reviews',
    LOGS: 'admin/logs',
    PRODUCT_STATUS: (productId: number) => `admin/products/${productId}/status`,
    REVIEW_STATUS: (reviewId: number) => `admin/reviews/${reviewId}/status`,
    EXPORT: 'admin/export',
    DOWNLOAD: (url: string) => url, // External URL
    DELETE_PRODUCT: (productId: number) => `admin/products/${productId}`,
    USERS: 'admin/users',
    DELETE_USER: (userId: number) => `admin/users/${userId}`,
    PRODUCTS: 'admin/products',
    APPROVE_PRODUCT: (productId: number) => `admin/products/${productId}/approve`,
    REJECT_PRODUCT: (productId: number) => `admin/products/${productId}/reject`,
    BLOCK_PRODUCT: (productId: number) => `admin/products/${productId}/block`,
    BOOKINGS: 'admin/bookings',
    REQUESTS: 'admin/requests'
  }
};

/**
 * API Base Configuration
 */
export const API_CONFIG = {
  BASE_URL: '/api',
  TIMEOUT: 30000, // 30 seconds
  RETRY_ATTEMPTS: 2
};
