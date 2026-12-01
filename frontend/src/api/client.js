/**
 * HTTP client (FE-001).
 *
 * Contract: specs/API.md §1 — every response is `{ success, data, meta }` and every
 * error is `{ success: false, error: { code, message, details } }`.
 *
 * Security (specs/SECURITY.md §3, specs/API.md §2): sessions live in HttpOnly cookies.
 * This module never reads, stores or forwards tokens; it only sets `withCredentials`.
 */
import axios from 'axios';
import { CLIENT_ERROR_CODES, ERROR_CODES } from '../lib/constants.js';

export const API_BASE_URL = (import.meta.env && import.meta.env.VITE_API_URL) || '/api/v1';

const NETWORK_MESSAGE = 'Unable to reach the server. Check your connection and try again.';
const TIMEOUT_MESSAGE = 'The request timed out. Try again.';
const GENERIC_MESSAGE = 'The request could not be processed.';

const STATUS_FALLBACK = {
  400: { code: ERROR_CODES.VALIDATION_ERROR, message: GENERIC_MESSAGE },
  401: { code: ERROR_CODES.UNAUTHENTICATED, message: 'Your session has ended. Sign in again.' },
  403: { code: ERROR_CODES.FORBIDDEN, message: 'You do not have access to this resource.' },
  404: { code: ERROR_CODES.NOT_FOUND, message: 'The requested resource was not found.' },
  409: { code: ERROR_CODES.CONFLICT, message: 'The request conflicts with the current state.' },
  429: { code: ERROR_CODES.RATE_LIMITED, message: 'Too many requests. Try again shortly.' },
  500: { code: ERROR_CODES.INTERNAL_ERROR, message: 'Something went wrong on our side.' },
  502: { code: ERROR_CODES.INTERNAL_ERROR, message: 'Something went wrong on our side.' },
  503: { code: ERROR_CODES.INTERNAL_ERROR, message: 'The service is temporarily unavailable.' },
  504: { code: ERROR_CODES.INTERNAL_ERROR, message: 'The service did not respond in time.' },
};

/** Error object carrying the normalized API error fields. */
export class ApiError extends Error {
  constructor({ status = 0, code = ERROR_CODES.INTERNAL_ERROR, message, details = null } = {}) {
    super(message || GENERIC_MESSAGE);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function fallbackForStatus(status) {
  return (
    STATUS_FALLBACK[status] ||
    (status >= 500
      ? STATUS_FALLBACK[500]
      : { code: ERROR_CODES.INTERNAL_ERROR, message: GENERIC_MESSAGE })
  );
}

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Unwrap a success envelope: `{ success, data, meta }` -> `data`.
 * A failed envelope throws an `ApiError` built from `normalizeError`.
 * Non-envelope payloads are returned untouched.
 */
export function unwrapEnvelope(payload) {
  if (!isPlainObject(payload)) return payload;
  if (payload.success === false || isPlainObject(payload.error)) {
    throw new ApiError(normalizeError({ response: { status: 0, data: payload } }));
  }
  return hasOwn(payload, 'data') ? payload.data : payload;
}

/** Same as `unwrapEnvelope` but keeps pagination metadata (`meta`) alongside the data. */
export function unwrapEnvelopeWithMeta(payload) {
  const data = unwrapEnvelope(payload);
  const meta = isPlainObject(payload) && hasOwn(payload, 'meta') ? payload.meta : null;
  return { data, meta };
}

/**
 * Normalize anything thrown by the client into `{ status, code, message, details }`.
 * Handles the backend error envelope, bare HTTP failures, timeouts and offline/network
 * failures. Never exposes raw server text, stack traces or provider details.
 */
export function normalizeError(error) {
  if (error instanceof ApiError) {
    return {
      status: error.status,
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    };
  }

  if (!error || !error.response) {
    const isTimeout =
      error &&
      (error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT' ||
        /timeout/i.test(String(error.message || '')));
    return {
      status: 0,
      code: isTimeout ? CLIENT_ERROR_CODES.TIMEOUT : CLIENT_ERROR_CODES.NETWORK_ERROR,
      message: isTimeout ? TIMEOUT_MESSAGE : NETWORK_MESSAGE,
      details: null,
    };
  }

  const { status } = error.response;
  const body = error.response.data;
  const envelope = isPlainObject(body) && isPlainObject(body.error) ? body.error : null;

  if (envelope) {
    return {
      status,
      code:
        typeof envelope.code === 'string' && envelope.code
          ? envelope.code
          : fallbackForStatus(status).code,
      message:
        typeof envelope.message === 'string' && envelope.message
          ? envelope.message
          : fallbackForStatus(status).message,
      details: envelope.details ?? null,
    };
  }

  const fallback = fallbackForStatus(status);
  return { status, code: fallback.code, message: fallback.message, details: null };
}

/** Convenience: thrown errors from the interceptor are `ApiError` instances. */
export function toApiError(error) {
  const normalized = normalizeError(error);
  const apiError = new ApiError(normalized);
  apiError.cause = error;
  return apiError;
}

let unauthorizedHandler = null;

/**
 * Register the single handler invoked when the API answers `401`.
 * Auth logic (redirect to `/login`, clearing UI state) arrives with FE-101; this
 * module deliberately contains no authentication behaviour of its own.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

function handleUnauthorized(normalized) {
  if (typeof unauthorizedHandler === 'function') {
    try {
      unauthorizedHandler(normalized);
    } catch {
      // A failing handler must never break request error propagation.
    }
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => {
    const { data, meta } = unwrapEnvelopeWithMeta(response.data);
    response.data = data;
    response.meta = meta;
    return response;
  },
  (error) => {
    const normalized = normalizeError(error);
    if (normalized.status === 401) handleUnauthorized(normalized);
    return Promise.reject(toApiError(error));
  },
);

export default apiClient;
