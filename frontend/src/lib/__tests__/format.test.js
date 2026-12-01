import { describe, expect, it } from 'vitest';
import { formatDateUTC, formatMoneyCents, formatPercentBp, formatScaledQty } from '../format.js';

describe('formatMoneyCents', () => {
  it('formats integer minor units as USD', () => {
    expect(formatMoneyCents(1000000)).toBe('$10,000.00');
    expect(formatMoneyCents(0)).toBe('$0.00');
    expect(formatMoneyCents(-2550)).toBe('-$25.50');
  });

  it('shows a placeholder for missing values and rejects non-integer input', () => {
    expect(formatMoneyCents(null)).toBe('—');
    expect(() => formatMoneyCents(10.5)).toThrow(TypeError);
  });

  it('can force an explicit sign for deltas', () => {
    expect(formatMoneyCents(12345, { signed: true })).toBe('+$123.45');
  });
});

describe('formatPercentBp', () => {
  it('formats basis points as a percentage', () => {
    expect(formatPercentBp(100)).toBe('1.00%');
    expect(formatPercentBp(10)).toBe('0.10%');
    expect(formatPercentBp(200)).toBe('2.00%');
  });

  it('supports signed output for P/L deltas', () => {
    expect(formatPercentBp(-125, { signed: true })).toBe('-1.25%');
  });
});

describe('formatDateUTC', () => {
  it('formats a fixed instant in UTC', () => {
    expect(formatDateUTC('2026-01-02T03:04:05.000Z')).toBe('2026-01-02 03:04 UTC');
    expect(formatDateUTC(Date.UTC(2026, 0, 2, 23, 59, 0))).toBe('2026-01-02 23:59 UTC');
  });

  it('returns a placeholder for invalid input', () => {
    expect(formatDateUTC('not-a-date')).toBe('—');
    expect(formatDateUTC(undefined)).toBe('—');
  });
});

describe('formatScaledQty', () => {
  it('formats scaled integer quantities at instrument precision', () => {
    expect(formatScaledQty(15000, 4)).toBe('1.5');
    expect(formatScaledQty(100000000, 4)).toBe('10,000');
    expect(formatScaledQty(12345, 2)).toBe('123.45');
    expect(formatScaledQty(7, 0)).toBe('7');
  });

  it('rejects non-integer quantities', () => {
    expect(() => formatScaledQty(1.5, 4)).toThrow(TypeError);
  });
});
