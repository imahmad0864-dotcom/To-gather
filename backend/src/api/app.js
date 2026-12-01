import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config as defaultConfig } from '../platform/config.js';
import { logger as defaultLogger, httpLogger, attachRequestId } from '../platform/logger.js';
import { asyncHandler, errorHandler, notFoundHandler, sendError, sendSuccess } from '../platform/http.js';
import { ERROR_CODES } from '../platform/errors.js';
import { isConnected } from '../platform/db.js';
import { apiRouter } from './routes.js';

const JSON_BODY_LIMIT = '100kb';

/**
 * Build the Express application. Tests call this factory directly; the process
 * entrypoint (`server.js`) only adds configuration loading, DB connection and
 * graceful shutdown.
 *
 * @param {object} [options]
 * @param {import('../platform/config.js').config} [options.config]
 * @param {() => boolean | Promise<boolean>} [options.isReady] readiness probe (mounts /ready)
 * @param {import('pino').Logger} [options.logger]
 */
export function createApp({
  config = defaultConfig,
  isReady = isConnected,
  logger = defaultLogger,
} = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use(helmet());

  const allowedOrigins = new Set(config.corsOrigins);
  app.use(
    cors({
      origin(origin, callback) {
        // Same-origin/server-to-server requests have no Origin header.
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        logger.warn({ origin }, 'blocked CORS origin');
        return callback(null, false);
      },
      credentials: true,
      maxAge: 600,
    }),
  );

  app.use(cookieParser(config.COOKIE_SECRET));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  app.use(httpLogger);
  app.use(attachRequestId);

  app.get('/health', (_req, res) => {
    sendSuccess(res, {
      status: 'ok',
      service: 'to-gather-api',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get(
    '/ready',
    asyncHandler(async (_req, res) => {
      let ready = false;
      try {
        ready = Boolean(await isReady());
      } catch (err) {
        logger.warn({ err }, 'readiness check failed');
        ready = false;
      }
      if (!ready) {
        return sendError(res, {
          status: 503,
          code: ERROR_CODES.SERVICE_UNAVAILABLE,
          message: 'Service is not ready.',
        });
      }
      return sendSuccess(res, {
        status: 'ready',
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    }),
  );

  // Base limiter for the versioned API surface. Feature routes may layer
  // stricter limits (login, reset, verification resend) on top of this.
  const baseLimiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    limit: config.RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, {
        status: 429,
        code: ERROR_CODES.RATE_LIMITED,
        message: 'Too many requests. Please try again later.',
      });
    },
  });
  app.use('/api', baseLimiter);

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
