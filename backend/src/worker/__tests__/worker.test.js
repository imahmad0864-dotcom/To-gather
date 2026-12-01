import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestDb, stopTestDb } from '../../test-utils/db.js';
import { isConnected } from '../../platform/db.js';
import { listHandlers } from '../handlers.js';
import { startWorker, stopWorker } from '../worker.js';

let context = null;

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  if (context) {
    await stopWorker(context);
    context = null;
  }
  await stopTestDb();
});

describe('worker process', () => {
  it('starts Agenda on the Mongoose connection with no business jobs', async () => {
    context = await startWorker();

    expect(context.agenda).toBeDefined();
    expect(listHandlers()).toEqual([]);

    const collections = await mongoose.connection.db
      .listCollections({ name: 'agendaJobs' })
      .toArray();
    expect(collections).toHaveLength(1);
    expect(isConnected()).toBe(true);
  });

  it('stops cleanly and releases the database connection', async () => {
    await stopWorker(context);
    context = null;

    expect(isConnected()).toBe(false);
  });
});
