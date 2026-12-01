import { createApp } from '../api/app.js';

/**
 * Build the application for tests. Same factory as production, so middleware,
 * envelopes and error handling are exercised exactly as deployed.
 */
export function createTestApp(options = {}) {
  return createApp(options);
}
