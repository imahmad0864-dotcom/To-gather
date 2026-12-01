import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { config } from '../platform/config.js';
import { connect, disconnect } from '../platform/db.js';
import { logger } from '../platform/logger.js';
import { createApp } from './app.js';

/**
 * Boot the API: connect Mongo, build the app, listen, and return a context
 * that `shutdown()` can close. Port 0 asks the OS for an ephemeral port (tests).
 */
export async function startServer({ port = config.PORT, host, appConfig = config } = {}) {
  await connect();

  const app = createApp({ config: appConfig });
  const server = await new Promise((resolve, reject) => {
    const httpServer = host ? app.listen(port, host) : app.listen(port);
    httpServer.once('listening', () => resolve(httpServer));
    httpServer.once('error', reject);
  });

  const address = server.address();
  const boundPort = typeof address === 'object' && address ? address.port : port;
  const url = `http://127.0.0.1:${boundPort}`;
  logger.info(
    { url, port: boundPort, env: config.NODE_ENV, database: 'connected' },
    'API listening',
  );

  return { app, server, url };
}

/**
 * Graceful shutdown: stop accepting connections, close them, then disconnect
 * the database. Idempotent enough for signal handlers to call once.
 */
export async function shutdown({ server, signal = 'SIGTERM' } = {}) {
  logger.info({ signal }, 'shutting down API');

  if (server && server.listening) {
    await new Promise((resolve) => {
      server.close(() => resolve());
      // Node 18+: stop keep-alive connections from delaying exit indefinitely.
      if (typeof server.closeIdleConnections === 'function') server.closeIdleConnections();
    });
  }

  await disconnect();
  logger.info('API shutdown complete');
}

function installSignalHandlers(context) {
  let stopping = false;
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      if (stopping) return;
      stopping = true;
      const forceExit = setTimeout(() => {
        logger.error({ signal }, 'graceful shutdown timed out; forcing exit');
        process.exit(1);
      }, 10_000);
      forceExit.unref();

      shutdown({ ...context, signal })
        .then(() => process.exit(0))
        .catch((err) => {
          logger.error({ err, signal }, 'graceful shutdown failed');
          process.exit(1);
        });
    });
  }
}

async function main() {
  const context = await startServer();
  installSignalHandlers(context);
}

const entryFile = process.argv[1];
const invokedDirectly =
  Boolean(entryFile) && pathToFileURL(path.resolve(entryFile)).href === import.meta.url;

if (invokedDirectly) {
  main().catch((err) => {
    logger.error({ err }, 'failed to start API');
    process.exit(1);
  });
}
