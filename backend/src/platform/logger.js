import { randomUUID } from 'node:crypto';
import pino from 'pino';
import pinoHttp from 'pino-http';
import { config } from './config.js';

const level = config.isTest ? 'silent' : config.LOG_LEVEL;

/**
 * Structured application logger. Tests run silent so assertions stay readable.
 * `pino-pretty` is a dev dependency; pipe the dev process through it when wanted:
 *   npm run dev:api -w backend | npx pino-pretty
 */
export const logger = pino({
  level,
  base: { service: 'to-gather-backend', env: config.NODE_ENV },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
    ],
    censor: '[redacted]',
  },
});

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;

function resolveRequestId(req) {
  const headerValue = req?.headers?.['x-request-id'];
  if (typeof headerValue === 'string' && REQUEST_ID_PATTERN.test(headerValue)) {
    return headerValue;
  }
  return randomUUID();
}

/**
 * HTTP request logger. Reuses an inbound `x-request-id` when it is well formed,
 * otherwise generates one, and echoes it on the response for correlation.
 */
export const httpLogger = pinoHttp({
  logger,
  genReqId(req, res) {
    const id = resolveRequestId(req);
    if (res && typeof res.setHeader === 'function') {
      try {
        res.setHeader('x-request-id', id);
      } catch {
        // Response may already be committed in unusual error paths; ignore.
      }
    }
    return id;
  },
  customLogLevel(_req, res, err) {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  customSuccessMessage(req, res) {
    return `${req.method} ${req.originalUrl ?? req.url} -> ${res.statusCode}`;
  },
  customErrorMessage(req, res, err) {
    return `${req.method} ${req.originalUrl ?? req.url} -> ${res.statusCode}: ${err.message}`;
  },
});

/**
 * Guarantees `req.id` and the `x-request-id` response header even if the
 * underlying pino-http version does not provide `res` to `genReqId`.
 */
export function attachRequestId(req, res, next) {
  if (!req.id) req.id = resolveRequestId(req);
  if (!res.headersSent) {
    res.setHeader('x-request-id', String(req.id));
  }
  next();
}
