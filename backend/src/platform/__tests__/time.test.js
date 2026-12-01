import { describe, expect, it } from 'vitest';
import { createClock, nowIso, utcNow } from '../time.js';
import { createTestClock } from '../../test-utils/clock.js';

describe('time helpers', () => {
  it('utcNow returns Date instances in UTC ISO format', () => {
    const now = utcNow();
    expect(now).toBeInstanceOf(Date);
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it('createClock is deterministic and supports set/advance/reset', () => {
    const clock = createTestClock('2026-01-01T00:00:00.000Z');
    expect(clock.nowIso()).toBe('2026-01-01T00:00:00.000Z');

    clock.advance(60_000);
    expect(clock.nowIso()).toBe('2026-01-01T00:01:00.000Z');

    clock.set('2026-06-15T12:30:00.000Z');
    expect(clock.now().toISOString()).toBe('2026-06-15T12:30:00.000Z');

    clock.advance(-1_000);
    expect(clock.nowIso()).toBe('2026-06-15T12:29:59.000Z');

    clock.reset();
    expect(clock.nowIso()).toBe('2026-01-01T00:00:00.000Z');
  });

  it('never leaks a mutable Date reference', () => {
    const clock = createClock(new Date('2026-01-01T00:00:00.000Z'));
    const a = clock.now();
    a.setUTCFullYear(1999);
    expect(clock.nowIso()).toBe('2026-01-01T00:00:00.000Z');
  });

  it('validates inputs', () => {
    const clock = createTestClock();
    expect(() => clock.set('not-a-date')).toThrow(TypeError);
    expect(() => clock.advance(Number.NaN)).toThrow(TypeError);
    expect(() => setInvalid()).toThrow(TypeError);
  });
});

function setInvalid() {
  createClock('not-a-date');
}
