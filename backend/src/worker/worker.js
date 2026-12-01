import path from 'node:path';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { Agenda } from 'agenda';
import { MongoBackend } from '@agendajs/mongo-backend';
import { config } from '../platform/config.js';
import { connect, disconnect } from '../platform/db.js';
import { logger } from '../platform/logger.js';
import { listHandlers } from './handlers.js';

/**
 * Build an Agenda instance on top of the Mongoose connection.
 *
 * Agenda 6 keeps storage in a separate backend package; `MongoBackend` receives
 * the existing driver `Db`, so the worker shares the API's Mongoose connection
 * and never owns/closes it itself.
 */
export function createAgenda({ db = mongoose.connection.db, collection = 'agendaJobs' } = {}) {
  if (!db) {
    throw new Error('createAgenda requires a connected MongoDB database (call connect() first)');
  }
  const backend = new MongoBackend({ mongo: db, collection });
  const agenda = new Agenda({
    backend,
    processEvery: '30 seconds',
    maxConcurrency: 20,
    defaultConcurrency: 5,
  });
  agenda.on('error', (err) => logger.error({ err }, 'agenda error'));
  return agenda;
}

/**
 * Start the worker: connect Mongo, start Agenda processing and report idleness.
 * No business jobs are defined in BE-001; later tickets register definitions
 * here from their module `*.jobs.js` files (using the `handlers.js` registry).
 */
export async function startWorker() {
  await connect();
  const agenda = createAgenda();
  await agenda.start();
  logger.info(
    {
      env: config.NODE_ENV,
      collection: 'agendaJobs',
      registeredHandlers: listHandlers(),
    },
    'worker started (idle: no business job definitions registered yet)',
  );
  return { agenda };
}

/**
 * Graceful shutdown: stop Agenda (unlocks jobs, closes polling) and disconnect.
 */
export async function stopWorker({ agenda, signal = 'SIGTERM' } = {}) {
  logger.info({ signal }, 'shutting down worker');
  if (agenda) {
    await agenda.stop();
  }
  await disconnect();
  logger.info('worker shutdown complete');
}

function installSignalHandlers(context) {
  let stopping = false;
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      if (stopping) return;
      stopping = true;
      const forceExit = setTimeout(() => {
        logger.error({ signal }, 'graceful worker shutdown timed out; forcing exit');
        process.exit(1);
      }, 10_000);
      forceExit.unref();

      stopWorker({ ...context, signal })
        .then(() => process.exit(0))
        .catch((err) => {
          logger.error({ err, signal }, 'graceful worker shutdown failed');
          process.exit(1);
        });
    });
  }
}

async function main() {
  const context = await startWorker();
  installSignalHandlers(context);
}

const entryFile = process.argv[1];
const invokedDirectly =
  Boolean(entryFile) && pathToFileURL(path.resolve(entryFile)).href === import.meta.url;

if (invokedDirectly) {
  main().catch((err) => {
    logger.error({ err }, 'failed to start worker');
    process.exit(1);
  });
}
