/**
 * Canonical error codes shared by the API, worker and (mirrored) the frontend.
 * Codes are part of the public API contract — never rename without a decision.
 */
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
  // Readiness probe only.
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
});

/**
 * Application error carrying an HTTP status, a stable machine-readable code,
 * optional client-safe details and an `expose` flag controlling whether the
 * message may reach the client.
 */
export class AppError extends Error {
  constructor({
    status = 500,
    code = ERROR_CODES.INTERNAL_ERROR,
    message = 'Something went wrong.',
    details = null,
    expose,
    cause,
  } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'AppError';
    this.status = status;
    this.statusCode = status;
    this.code = code;
    this.details = details;
    this.expose = expose ?? status < 500;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }
}

export function badRequest(message = 'The request could not be processed.', details = null) {
  return new AppError({ status: 400, code: ERROR_CODES.VALIDATION_ERROR, message, details });
}

export function unauthenticated(message = 'Authentication is required.') {
  return new AppError({ status: 401, code: ERROR_CODES.UNAUTHENTICATED, message });
}

export function forbidden(message = 'You do not have access to this resource.') {
  return new AppError({ status: 403, code: ERROR_CODES.FORBIDDEN, message });
}

export function notFound(message = 'Resource not found.') {
  return new AppError({ status: 404, code: ERROR_CODES.NOT_FOUND, message });
}

export function conflict(message = 'The request conflicts with the current state.', code = ERROR_CODES.CONFLICT) {
  return new AppError({ status: 409, code, message });
}
