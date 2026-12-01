import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearTestDb, startTestDb, stopTestDb } from '../../test-utils/db.js';
import { errorHandler, notFoundHandler, sendSuccess } from '../http.js';
import {
  IdempotencyRecord,
  hashRequest,
  requireIdempotency,
  stableStringify,
} from '../idempotency.js';

let orderCalls = 0;
let slowCalls = 0;
let flakyCalls = 0;

const app = express();
app.use(express.json());

app.post('/orders', requireIdempotency(), (req, res) => {
  orderCalls += 1;
  return sendSuccess(res, { orderId: 'order-1', received: req.body }, {}, 201);
});

app.post('/slow', requireIdempotency(), async (_req, res) => {
  slowCalls += 1;
  await new Promise((resolve) => setTimeout(resolve, 300));
  return sendSuccess(res, { slow: true }, {}, 201);
});

app.post('/flaky', requireIdempotency(), (_req, res, next) => {
  flakyCalls += 1;
  if (flakyCalls === 1) return next(new Error('transient failure'));
  return sendSuccess(res, { recovered: true }, {}, 201);
});

app.use(notFoundHandler);
app.use(errorHandler);

beforeAll(async () => {
  await startTestDb();
  // Ensure the unique {key, scope} index exists before concurrency assertions.
  await IdempotencyRecord.init();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearTestDb();
  orderCalls = 0;
  slowCalls = 0;
  flakyCalls = 0;
});

describe('hashRequest', () => {
  it('is independent of object key order', () => {
    const a = hashRequest('POST', '/orders', { symbol: 'AAPL', qty: 10 });
    const b = hashRequest('post', '/orders', { qty: 10, symbol: 'AAPL' });
    expect(a).toBe(b);
    expect(a).toHaveLength(64);
  });

  it('changes with method, path or body', () => {
    const base = hashRequest('POST', '/orders', { symbol: 'AAPL' });
    expect(hashRequest('PUT', '/orders', { symbol: 'AAPL' })).not.toBe(base);
    expect(hashRequest('POST', '/orders/2', { symbol: 'AAPL' })).not.toBe(base);
    expect(hashRequest('POST', '/orders', { symbol: 'MSFT' })).not.toBe(base);
  });

  it('serializes deterministically', () => {
    expect(stableStringify({ b: 1, a: [2, { d: 3, c: 4 }] })).toBe('{"a":[2,{"c":4,"d":3}],"b":1}');
  });
});

describe('requireIdempotency', () => {
  it('rejects a request without an Idempotency-Key', async () => {
    const res = await request(app).post('/orders').send({ symbol: 'AAPL' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(orderCalls).toBe(0);
  });

  it('replays the stored response for the same key and body', async () => {
    const first = await request(app)
      .post('/orders')
      .set('Idempotency-Key', 'key-replay')
      .send({ symbol: 'AAPL' });
    const second = await request(app)
      .post('/orders')
      .set('Idempotency-Key', 'key-replay')
      .send({ symbol: 'AAPL' });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.headers['idempotent-replay']).toBe('true');
    expect(second.body).toEqual(first.body);
    expect(orderCalls).toBe(1);

    const record = await IdempotencyRecord.findOne({ key: 'key-replay' }).lean();
    expect(record.state).toBe('completed');
    expect(record.statusCode).toBe(201);
    expect(record.responseBody).toEqual(first.body);
  });

  it('returns 409 IDEMPOTENCY_CONFLICT when the key is reused with a different body', async () => {
    const first = await request(app)
      .post('/orders')
      .set('Idempotency-Key', 'key-conflict')
      .send({ symbol: 'AAPL' });
    const second = await request(app)
      .post('/orders')
      .set('Idempotency-Key', 'key-conflict')
      .send({ symbol: 'MSFT' });

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('IDEMPOTENCY_CONFLICT');
    expect(orderCalls).toBe(1);
  });

  it('returns 409 while a matching request is still in progress', async () => {
    await IdempotencyRecord.create({
      key: 'key-inflight',
      scope: 'POST /orders',
      requestHash: hashRequest('POST', '/orders', { symbol: 'AAPL' }),
      state: 'in_progress',
    });

    const res = await request(app)
      .post('/orders')
      .set('Idempotency-Key', 'key-inflight')
      .send({ symbol: 'AAPL' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('IDEMPOTENCY_CONFLICT');
    expect(orderCalls).toBe(0);
  });

  it('does not run the handler twice for concurrent duplicate requests', async () => {
    const send = () =>
      request(app).post('/slow').set('Idempotency-Key', 'key-concurrent').send({ x: 1 });
    const [a, b] = await Promise.all([send(), send()]);

    expect(slowCalls).toBe(1);
    expect([a.status, b.status].sort()).toContain(201);
    const other = a.status === 201 ? b : a;
    if (other.status === 409) {
      expect(other.body.error.code).toBe('IDEMPOTENCY_CONFLICT');
    } else {
      // The first request may have completed before the duplicate looked up.
      expect(other.headers['idempotent-replay']).toBe('true');
    }
  });

  it('deletes the record after a server error so the command can be retried', async () => {
    const failed = await request(app)
      .post('/flaky')
      .set('Idempotency-Key', 'key-retry')
      .send({ x: 1 });

    expect(failed.status).toBe(500);
    expect(await IdempotencyRecord.countDocuments({ key: 'key-retry' })).toBe(0);

    const retried = await request(app)
      .post('/flaky')
      .set('Idempotency-Key', 'key-retry')
      .send({ x: 1 });

    expect(retried.status).toBe(201);
    expect(retried.body.data).toEqual({ recovered: true });
    expect(flakyCalls).toBe(2);
  });

  it('scopes the same key per route so different commands do not collide', async () => {
    const orders = await request(app)
      .post('/orders')
      .set('Idempotency-Key', 'shared-key')
      .send({ x: 1 });
    const slow = await request(app)
      .post('/slow')
      .set('Idempotency-Key', 'shared-key')
      .send({ x: 1 });

    expect(orders.status).toBe(201);
    expect(slow.status).toBe(201);
    expect(slow.headers['idempotent-replay']).toBeUndefined();
  });

  it('rejects an oversized key', async () => {
    const res = await request(app)
      .post('/orders')
      .set('Idempotency-Key', 'k'.repeat(256))
      .send({ symbol: 'AAPL' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
