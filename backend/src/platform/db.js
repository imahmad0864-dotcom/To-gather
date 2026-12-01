import mongoose from 'mongoose';
import { config } from './config.js';
import { logger } from './logger.js';

/**
 * Connect Mongoose. Idempotent: a second call while connected is a no-op, which
 * lets the API server and tests share one connection safely.
 */
export async function connect(uri = config.MONGODB_URI, options = {}) {
  const state = mongoose.connection.readyState;
  if (state === 1 || state === 2) {
    return mongoose;
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
    ...options,
  });
  logger.info({ uri: redactMongoUri(uri) }, 'mongoose connected');
  return mongoose;
}

/**
 * Disconnect Mongoose. Safe to call when already disconnected.
 */
export async function disconnect() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('mongoose disconnected');
  }
}

/**
 * Run `fn(session)` inside a multi-document transaction.
 *
 * `session.withTransaction` commits on success, aborts when `fn` throws (the
 * error is rethrown) and retries transient transaction errors per MongoDB
 * semantics. The session is always closed, even on failure.
 *
 * Requires a replica set (or sharded cluster); standalone MongoDB cannot run
 * multi-document transactions.
 */
export async function withTransaction(fn, transactionOptions = {}) {
  if (typeof fn !== 'function') {
    throw new TypeError('withTransaction(fn) requires a function');
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    }, transactionOptions);
    return result;
  } finally {
    try {
      await session.endSession();
    } catch (err) {
      logger.warn({ err }, 'failed to end mongoose session');
    }
  }
}

export function isConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Readiness probe: true only when the driver can round-trip a ping.
 */
export async function ping() {
  if (!isConnected()) return false;
  try {
    const db = mongoose.connection.db;
    if (!db) return false;
    await db.admin().command({ ping: 1 });
    return true;
  } catch (err) {
    logger.warn({ err }, 'mongodb ping failed');
    return false;
  }
}

function redactMongoUri(uri) {
  try {
    const parsed = new URL(uri);
    if (parsed.password) parsed.password = '[redacted]';
    return parsed.toString();
  } catch {
    return 'mongodb://[unparseable-uri]';
  }
}
