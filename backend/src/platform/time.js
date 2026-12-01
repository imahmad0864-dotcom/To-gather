/**
 * UTC time helpers. All persisted and API timestamps are UTC ISO-8601.
 * `createClock` provides a deterministic clock for tests and for code that
 * needs an injectable "now".
 */

export function utcNow() {
  return new Date();
}

export function nowIso() {
  return new Date().toISOString();
}

export function epochMs() {
  return Date.now();
}

function toDate(value) {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`Invalid clock date: ${String(value)}`);
  }
  return date;
}

/**
 * Deterministic clock. `now()` returns a copy so callers cannot mutate state.
 */
export function createClock(start = new Date()) {
  let current = toDate(start);

  const clock = {
    now() {
      return new Date(current.getTime());
    },
    nowIso() {
      return current.toISOString();
    },
    /** Set the clock to an absolute instant and return the new ISO string. */
    set(value) {
      current = toDate(value);
      return current.toISOString();
    },
    /** Move the clock forward (or backward for a negative delta) by milliseconds. */
    advance(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) {
        throw new TypeError('clock.advance(ms) requires a finite number of milliseconds');
      }
      current = new Date(current.getTime() + ms);
      return current.toISOString();
    },
    /** Reset back to the clock's initial instant. */
    reset() {
      current = toDate(start);
      return current.toISOString();
    },
  };

  return clock;
}

/** Default system clock, injectable in place of `createClock()`. */
export const systemClock = Object.freeze({
  now: utcNow,
  nowIso,
});
