/**
 * Authentication Storage Keys
 * Single source of truth for all authentication-related localStorage/sessionStorage keys
 */
export const AUTH_STORAGE_KEYS = {
  /** JWT access token for HTTP requests and WebSocket connections */
  ACCESS_TOKEN: 'accessToken',

  /** Current user object stored in localStorage */
  CURRENT_USER: 'currentUser'
} as const;
