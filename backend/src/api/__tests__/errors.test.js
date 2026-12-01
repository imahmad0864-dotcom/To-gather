import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../../test-utils/app.js';
import { errorHandler, notFoundHandler, sendSuccess, validate } from '../../platform/http.js';

const EchoSchema = z.object({
  name: z.string().min(2),
  age: z.coerce.number().int().optional(),
});

/**
 * Throwaway app that exercises the shared middleware without adding test-only
 * routes to the production application.
 */
function buildMiniApp() {
  const app = express();
  app.use(express.json());

  app.post('/echo', validate(EchoSchema), (req, res) => {
    sendSuccess(res, req.valid.body, {}, 201);
  });

  app.get('/boom', () => {
    throw new Error('secret internal detail');
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe('error and validation envelopes', () => {
  it('returns a 404 envelope for unknown API routes without internals', async () => {
    const app = createTestApp();
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Resource not found.',
        details: null,
      },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/stack|node:internal/i);
  });

  it('returns a 400 VALIDATION_ERROR envelope with field details', async () => {
    const res = await request(buildMiniApp()).post('/echo').send({ name: 'A' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details).toContainEqual(
      expect.objectContaining({ path: 'name' }),
    );
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toMatch(/stack|ZodError|node:internal/i);
  });

  it('exposes validated data on req.valid.body for valid input', async () => {
    const res = await request(buildMiniApp()).post('/echo').send({ name: 'Ada', age: '36' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      success: true,
      data: { name: 'Ada', age: 36 },
      meta: {},
    });
  });

  it('maps malformed JSON to a 400 VALIDATION_ERROR envelope', async () => {
    const res = await request(buildMiniApp())
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"name": "Ada",');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Malformed JSON body.');
  });

  it('maps unexpected errors to 500 INTERNAL_ERROR without leaking details', async () => {
    const res = await request(buildMiniApp()).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong.',
        details: null,
      },
    });
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('secret internal detail');
    expect(serialized).not.toMatch(/stack/i);
  });

  it('rejects non-Zod schemas passed to validate()', () => {
    expect(() => validate({})).toThrow(TypeError);
    expect(() => validate(z.object({}), 'cookies')).toThrow(TypeError);
  });
});
