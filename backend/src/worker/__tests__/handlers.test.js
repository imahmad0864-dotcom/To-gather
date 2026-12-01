import { afterEach, describe, expect, it } from 'vitest';
import {
  clearHandlers,
  getHandler,
  listHandlers,
  registerHandler,
} from '../handlers.js';

describe('worker handler registry', () => {
  afterEach(() => {
    clearHandlers();
  });

  it('registers, retrieves and lists handlers', () => {
    const handler = async () => 'done';
    registerHandler('subscription.expire', handler);
    registerHandler('copy.execute', async () => 'copied');

    expect(getHandler('subscription.expire')).toBe(handler);
    expect(listHandlers()).toEqual(['subscription.expire', 'copy.execute']);
  });

  it('returns undefined for unknown types', () => {
    expect(getHandler('nope')).toBeUndefined();
    expect(listHandlers()).toEqual([]);
  });

  it('rejects duplicate registration for the same type', () => {
    registerHandler('dup', async () => {});
    expect(() => registerHandler('dup', async () => {})).toThrow(/already registered/i);
  });

  it('rejects invalid types and handlers', () => {
    expect(() => registerHandler('', async () => {})).toThrow(TypeError);
    expect(() => registerHandler('   ', async () => {})).toThrow(TypeError);
    expect(() => registerHandler(42, async () => {})).toThrow(TypeError);
    expect(() => registerHandler('valid', 'not-a-function')).toThrow(TypeError);
  });
});
