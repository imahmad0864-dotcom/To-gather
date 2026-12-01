import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../../test-utils/app.js';
import { isConnected } from '../../platform/db.js';

describe('health and readiness', () => {
  it('serves GET /health in the success envelope with a request id', async () => {
    const app = createTestApp();
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({ status: 'ok', service: 'to-gather-api' });
    expect(typeof res.body.data.uptimeSeconds).toBe('number');
    expect(res.body.meta).toEqual({});
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('echoes a well-formed inbound x-request-id', async () => {
    const app = createTestApp();
    const res = await request(app).get('/health').set('x-request-id', 'req-abc-123');

    expect(res.headers['x-request-id']).toBe('req-abc-123');
  });

  it('returns 503 from /ready when the database is disconnected', async () => {
    expect(isConnected()).toBe(false); // no DB started in this test file
    const app = createTestApp();
    const res = await request(app).get('/ready');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Service is not ready.',
        details: null,
      },
    });
  });

  it('returns 200 from /ready when the readiness probe reports healthy', async () => {
    const app = createTestApp({ isReady: async () => true });
    const res = await request(app).get('/ready');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({ status: 'ready', database: 'connected' });
  });

  it('fails closed when the readiness probe throws', async () => {
    const app = createTestApp({
      isReady: async () => {
        throw new Error('db exploded');
      },
    });
    const res = await request(app).get('/ready');

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(JSON.stringify(res.body)).not.toContain('db exploded');
  });
});
