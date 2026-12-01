import { describe, expect, it } from 'vitest';
import {
  ApiError,
  normalizeError,
  setUnauthorizedHandler,
  unwrapEnvelope,
  unwrapEnvelopeWithMeta,
} from '../client.js';
import { CLIENT_ERROR_CODES, ERROR_CODES } from '../../lib/constants.js';

describe('unwrapEnvelope', () => {
  it('returns the data of a success envelope', () => {
    expect(unwrapEnvelope({ success: true, data: { balance: 1000000 }, meta: {} })).toEqual({
      balance: 1000000,
    });
  });

  it('keeps pagination meta alongside the payload', () => {
    expect(
      unwrapEnvelopeWithMeta({ success: true, data: [1, 2], meta: { page: 1, limit: 2 } }),
    ).toEqual({ data: [1, 2], meta: { page: 1, limit: 2 } });
  });

  it('passes non-envelope payloads through unchanged', () => {
    expect(unwrapEnvelope(null)).toBeNull();
    expect(unwrapEnvelope('plain')).toBe('plain');
  });

  it('throws an ApiError for an error envelope', () => {
    expect(() =>
      unwrapEnvelope({
        success: false,
        error: { code: ERROR_CODES.FORBIDDEN, message: 'Not allowed', details: [] },
      }),
    ).toThrow(ApiError);
  });
});

describe('normalizeError', () => {
  it('normalizes the backend error envelope', () => {
    const error = {
      response: {
        status: 422,
        data: {
          success: false,
          error: {
            code: ERROR_CODES.RISK_LIMIT_EXCEEDED,
            message: 'Risk limit exceeded.',
            details: [{ path: 'riskPercent', message: 'Must be between 0.1% and 2%' }],
          },
        },
      },
    };

    expect(normalizeError(error)).toEqual({
      status: 422,
      code: 'RISK_LIMIT_EXCEEDED',
      message: 'Risk limit exceeded.',
      details: [{ path: 'riskPercent', message: 'Must be between 0.1% and 2%' }],
    });
  });

  it('normalizes a network failure without leaking internals', () => {
    const normalized = normalizeError(new Error('Network Error'));
    expect(normalized.status).toBe(0);
    expect(normalized.code).toBe(CLIENT_ERROR_CODES.NETWORK_ERROR);
    expect(normalized.details).toBeNull();
    expect(normalized.message).toMatch(/Unable to reach the server/);
  });

  it('normalizes a timeout', () => {
    const normalized = normalizeError({ code: 'ECONNABORTED', message: 'timeout of 0ms exceeded' });
    expect(normalized.code).toBe(CLIENT_ERROR_CODES.TIMEOUT);
  });

  it('falls back to a safe message for a bare HTTP failure', () => {
    const normalized = normalizeError({ response: { status: 503, data: '<html>oops</html>' } });
    expect(normalized).toEqual({
      status: 503,
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'The service is temporarily unavailable.',
      details: null,
    });
    expect(normalized.message).not.toContain('oops');
  });
});

describe('setUnauthorizedHandler', () => {
  it('accepts a handler and can be cleared', () => {
    const handler = () => {};
    expect(() => setUnauthorizedHandler(handler)).not.toThrow();
    expect(() => setUnauthorizedHandler(null)).not.toThrow();
  });
});
