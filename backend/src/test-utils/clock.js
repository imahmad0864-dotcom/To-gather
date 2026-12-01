import { createClock } from '../platform/time.js';

export { createClock };

/**
 * Deterministic fake clock for tests. Defaults to 2026-01-01T00:00:00Z.
 */
export function createTestClock(start = '2026-01-01T00:00:00.000Z') {
  return createClock(new Date(start));
}
