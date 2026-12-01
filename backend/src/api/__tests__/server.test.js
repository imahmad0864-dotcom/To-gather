import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestDb, stopTestDb } from '../../test-utils/db.js';
import { isConnected } from '../../platform/db.js';
import { shutdown, startServer } from '../server.js';

let context;

beforeAll(async () => {
  await startTestDb();
  context = await startServer({ port: 0 });
});

afterAll(async () => {
  if (context?.server?.listening) {
    await shutdown({ server: context.server });
  }
  await stopTestDb();
});

describe('API process boot', () => {
  it('serves /health and a healthy /ready over HTTP', async () => {
    const health = await fetch(`${context.url}/health`);
    expect(health.status).toBe(200);
    const healthBody = await health.json();
    expect(healthBody.success).toBe(true);
    expect(healthBody.data.status).toBe('ok');
    expect(health.headers.get('x-request-id')).toBeTruthy();

    const ready = await fetch(`${context.url}/ready`);
    expect(ready.status).toBe(200);
    const readyBody = await ready.json();
    expect(readyBody.success).toBe(true);
    expect(readyBody.data).toMatchObject({ status: 'ready', database: 'connected' });
    expect(isConnected()).toBe(true);
  });

  it('shuts down gracefully: closes the listener and disconnects the DB', async () => {
    await shutdown({ server: context.server, signal: 'SIGTERM' });

    expect(context.server.listening).toBe(false);
    expect(isConnected()).toBe(false);
    await expect(fetch(`${context.url}/health`)).rejects.toThrow();
  });
});
