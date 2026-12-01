import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { config } from './config.js';
import { logger } from './logger.js';
import { AppError, ERROR_CODES, badRequest } from './errors.js';
import { asyncHandler } from './http.js';

const { Schema } = mongoose;

/**
 * Idempotency records.
 *
 * Lifecycle:
 *  1. A request with an `Idempotency-Key` creates one record in `in_progress`
 *     state. The unique `{key, scope}` index makes a concurrent duplicate fail
 *     with E11000, which the middleware translates into 409.
 *  2. When the handler responds with a non-5xx status, the record becomes
 *     `completed` holding the status code and response body. A retry with the
 *     same key + same request hash replays that stored response
 *     (`Idempotent-Replay: true`) without re-running the handler.
 *  3. A response with status >= 500 deletes the record so the client may retry
 *     the operation safely instead of replaying a server failure.
 *  4. Records expire via a TTL index on `createdAt`. Cleanup is therefore
 *     eventual (MongoDB deletes in the background, up to ~60s late): a replayed
 *     key only guarantees deduplication inside the retention window.
 */
const IdempotencyRecordSchema = new Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 255 },
    scope: { type: String, required: true, trim: true, maxlength: 255 },
    requestHash: { type: String, required: true },
    state: {
      type: String,
      enum: ['in_progress', 'completed'],
      required: true,
      default: 'in_progress',
    },
    statusCode: { type: Number, default: null },
    responseBody: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true, versionKey: false },
);

IdempotencyRecordSchema.index({ key: 1, scope: 1 }, { unique: true, name: 'idempotency_key_scope' });
IdempotencyRecordSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: config.idempotencyTtlSeconds, name: 'idempotency_ttl' },
);

export const IdempotencyRecord =
  mongoose.models.IdempotencyRecord ??
  mongoose.model('IdempotencyRecord', IdempotencyRecordSchema);

/**
 * Deterministic JSON serialization: object keys are sorted recursively so two
 * semantically identical bodies hash identically regardless of key order.
 * Mirrors JSON.stringify semantics (undefined object props are dropped,
 * undefined array items become null).
 */
export function stableStringify(value) {
  if (value === undefined) return 'null';
  if (typeof value === 'bigint') return JSON.stringify(value.toString());
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? 'null' : stableStringify(item))).join(',')}]`;
  }
  if (typeof value.toJSON === 'function') {
    return stableStringify(value.toJSON());
  }
  const keys = Object.keys(value)
    .filter((key) => value[key] !== undefined)
    .sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
}

/**
 * Pure helper: sha256 of `{method, path, body}` in canonical form.
 */
export function hashRequest(method, path, body) {
  const canonical = stableStringify({
    method: String(method ?? '').toUpperCase(),
    path: String(path ?? ''),
    body: body ?? null,
  });
  return createHash('sha256').update(canonical).digest('hex');
}

const DEFAULT_HEADER = 'idempotency-key';

/**
 * Middleware for critical commands.
 *
 * - Missing/blank header -> 400 VALIDATION_ERROR.
 * - Same key, different request hash -> 409 IDEMPOTENCY_CONFLICT.
 * - Completed record -> replay stored status + body with `Idempotent-Replay: true`.
 * - Record still in progress (concurrent request) -> 409 IDEMPOTENCY_CONFLICT.
 *
 * The response is only sent after the record is persisted, so a retry arriving
 * immediately after the first response is guaranteed to observe `completed`.
 * Handlers that never write a response (e.g. res.end()) leave the record
 * `in_progress` until the TTL index removes it; do not do that on critical routes.
 */
export function requireIdempotency(options = {}) {
  const headerName = (options.header ?? DEFAULT_HEADER).toLowerCase();

  return asyncHandler(async (req, res, next) => {
    const rawHeader = req.headers[headerName];
    const key = typeof rawHeader === 'string' ? rawHeader.trim() : '';

    if (!key) {
      throw badRequest('An Idempotency-Key header is required for this request.', [
        { field: 'Idempotency-Key', message: 'Header is required.' },
      ]);
    }
    if (key.length > 255) {
      throw badRequest('Idempotency-Key must be at most 255 characters.', [
        { field: 'Idempotency-Key', message: 'Too long.' },
      ]);
    }

    const path = `${req.baseUrl ?? ''}${req.path ?? ''}`;
    const scope = options.scope ?? `${req.method} ${path}`;
    const requestHash = hashRequest(req.method, path, req.body);

    let record;
    try {
      record = await IdempotencyRecord.create({ key, scope, requestHash, state: 'in_progress' });
    } catch (err) {
      if (err?.code !== 11000) throw err;

      const existing = await IdempotencyRecord.findOne({ key, scope }).lean();
      if (!existing) {
        // Another request released the record between the insert and this read.
        throw new AppError({
          status: 409,
          code: ERROR_CODES.IDEMPOTENCY_CONFLICT,
          message: 'A concurrent request with this Idempotency-Key is in progress. Retry shortly.',
        });
      }
      if (existing.requestHash !== requestHash) {
        throw new AppError({
          status: 409,
          code: ERROR_CODES.IDEMPOTENCY_CONFLICT,
          message: 'This Idempotency-Key was already used with a different request.',
        });
      }
      if (existing.state === 'completed') {
        res.setHeader('Idempotent-Replay', 'true');
        return res.status(existing.statusCode ?? 200).json(existing.responseBody ?? null);
      }
      throw new AppError({
        status: 409,
        code: ERROR_CODES.IDEMPOTENCY_CONFLICT,
        message: 'A concurrent request with this Idempotency-Key is in progress. Retry shortly.',
      });
    }

    req.idempotency = { key, scope, requestHash, recordId: record._id };

    let persisted = false;
    async function persistResponse(statusCode, body) {
      if (persisted) return;
      persisted = true;
      if (statusCode >= 500) {
        // Server failures are not authoritative outcomes: drop the record so a
        // retry can execute the command again.
        await IdempotencyRecord.deleteOne({ _id: record._id });
        return;
      }
      await IdempotencyRecord.updateOne(
        { _id: record._id },
        { $set: { state: 'completed', statusCode, responseBody: body ?? null } },
      );
    }

    // Persist before sending so an immediate retry always sees `completed`.
    function sendAfterPersist(originalSend, body) {
      persistResponse(res.statusCode, body)
        .catch((err) => {
          logger.warn({ err, requestId: req.id, key }, 'failed to persist idempotency response');
        })
        .finally(() => {
          if (!res.headersSent) originalSend(body);
        });
      return res;
    }

    const originalJson = res.json.bind(res);
    const originalSend = res.send.bind(res);
    let sending = false;

    res.json = function idempotentJson(body) {
      if (res.headersSent || sending) return originalJson(body);
      sending = true;
      return sendAfterPersist(originalJson, body);
    };

    res.send = function idempotentSend(body) {
      if (res.headersSent || sending) return originalSend(body);
      sending = true;
      return sendAfterPersist(originalSend, body);
    };

    return next();
  });
}
