/**
 * Shared frontend constants (FE-001).
 *
 * - `DISCLAIMER_TEXT` is the fixed, legally-worded disclosure rendered on every route.
 * - `ROUTE_TITLES` / `ROUTE_TICKETS` drive page titles and scaffold placeholders.
 * - `ERROR_CODES` mirrors IMPLEMENTATION.md §4 exactly; do not invent codes here.
 * - Order / position / pause vocabularies mirror specs/TRADING_RULES.md §2–8.
 * - No metrics, prices or user data live in this file, ever.
 */

export const DISCLAIMER_TEXT = 'Paper Trading · Simulated · No real money. No broker connection.';

/** Page titles for the shell topbar and document title. */
export const ROUTE_TITLES = Object.freeze({
  '/': 'Dashboard',
  '/login': 'Sign in',
  '/register': 'Create account',
  '/verify-email': 'Verify email',
  '/forgot-password': 'Forgot password',
  '/reset-password': 'Reset password',
  '/dashboard': 'Dashboard',
  '/positions': 'Open positions',
  '/history': 'Trade history',
  '/copy': 'Copy trading',
  '/plans': 'Plans & subscription',
  '/notifications': 'Notifications',
  '/settings': 'Account settings',
  '/admin': 'Admin overview',
  '/admin/master-trades': 'Master trades',
  '/admin/users': 'Users',
  '/admin/plans': 'Plans & subscriptions',
  '/admin/monitoring': 'Monitoring',
  '/admin/audit': 'Audit log',
});

/** Which ticket will implement each placeholder route. */
export const ROUTE_TICKETS = Object.freeze({
  '/login': 'FE-101',
  '/register': 'FE-101',
  '/verify-email': 'FE-101',
  '/forgot-password': 'FE-101',
  '/reset-password': 'FE-101',
  '/dashboard': 'FE-301',
  '/positions': 'FE-401',
  '/history': 'FE-501',
  '/copy': 'FE-601',
  '/plans': 'FE-201',
  '/notifications': 'FE-701',
  '/settings': 'FE-102',
  '/admin': 'FE-803',
  '/admin/master-trades': 'FE-801',
  '/admin/users': 'FE-802',
  '/admin/plans': 'FE-802',
  '/admin/monitoring': 'FE-803',
  '/admin/audit': 'FE-803',
});

/** Server error codes — mirror of IMPLEMENTATION.md §4. */
export const ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  MARKET_DATA_STALE: 'MARKET_DATA_STALE',
  RISK_LIMIT_EXCEEDED: 'RISK_LIMIT_EXCEEDED',
  INSUFFICIENT_BUYING_POWER: 'INSUFFICIENT_BUYING_POWER',
  IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
  HALT_ACTIVE: 'HALT_ACTIVE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

/** Codes the browser produces itself (never sent by the API). */
export const CLIENT_ERROR_CODES = Object.freeze({
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
});

export const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  PARTIALLY_FILLED: 'partially_filled',
  FILLED: 'filled',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
});

export const ORDER_STATUS_LABELS = Object.freeze({
  [ORDER_STATUS.PENDING]: 'Pending',
  [ORDER_STATUS.PARTIALLY_FILLED]: 'Partially filled',
  [ORDER_STATUS.FILLED]: 'Filled',
  [ORDER_STATUS.REJECTED]: 'Rejected',
  [ORDER_STATUS.CANCELLED]: 'Cancelled',
});

export const POSITION_STATUS = Object.freeze({
  OPEN: 'open',
  PARTIALLY_CLOSED: 'partially_closed',
  CLOSED: 'closed',
});

export const POSITION_STATUS_LABELS = Object.freeze({
  [POSITION_STATUS.OPEN]: 'Open',
  [POSITION_STATUS.PARTIALLY_CLOSED]: 'Partially closed',
  [POSITION_STATUS.CLOSED]: 'Closed',
});

/** Copy pause reasons (specs/TRADING_RULES.md §8). Manual and safety pauses differ. */
export const PAUSE_REASONS = Object.freeze({
  MANUAL: 'manual',
  SUBSCRIPTION_EXPIRED: 'subscription_expired',
  ACCOUNT_INACTIVE: 'account_inactive',
  INVALID_RISK_SETTINGS: 'invalid_risk_settings',
  MARKET_DATA_UNAVAILABLE: 'market_data_unavailable',
  TRADING_HALT: 'trading_halt',
  PLATFORM_MAINTENANCE: 'platform_maintenance',
});

export const PAUSE_REASON_LABELS = Object.freeze({
  [PAUSE_REASONS.MANUAL]: 'Paused manually',
  [PAUSE_REASONS.SUBSCRIPTION_EXPIRED]: 'Subscription expired',
  [PAUSE_REASONS.ACCOUNT_INACTIVE]: 'Simulation account unavailable',
  [PAUSE_REASONS.INVALID_RISK_SETTINGS]: 'Risk settings failed validation',
  [PAUSE_REASONS.MARKET_DATA_UNAVAILABLE]: 'Market data unavailable',
  [PAUSE_REASONS.TRADING_HALT]: 'Global trading halt active',
  [PAUSE_REASONS.PLATFORM_MAINTENANCE]: 'Platform maintenance',
});
