import { describe, expect, it } from 'vitest';
import {
  bpOf,
  bpToPercentString,
  floorDiv,
  mulDivFloor,
  sumCents,
} from '../money.js';

describe('money helpers (integer only)', () => {
  describe('sumCents', () => {
    it('sums varargs and arrays', () => {
      expect(sumCents(1, 2, 3)).toBe(6);
      expect(sumCents([1_000_000, -250_000])).toBe(750_000);
      expect(sumCents()).toBe(0);
    });

    it('rejects floating point and unsafe values', () => {
      expect(() => sumCents(1.5, 2)).toThrow(TypeError);
      expect(() => sumCents(Number.MAX_SAFE_INTEGER, 1)).toThrow(RangeError);
    });
  });

  describe('bpOf', () => {
    it('applies basis points and floors', () => {
      expect(bpOf(1_000_000, 100)).toBe(10_000); // 1% of $10,000
      expect(bpOf(1_000_000, 10)).toBe(1_000); // 0.1%
      expect(bpOf(1_000_000, 200)).toBe(20_000); // 2%
      expect(bpOf(999, 1)).toBe(0);
      expect(bpOf(10_001, 1)).toBe(1);
      expect(bpOf(1_000_000, 0)).toBe(0);
    });

    it('floors toward negative infinity for negative amounts', () => {
      expect(bpOf(-101, 50)).toBe(-1);
      expect(bpOf(-100, 50)).toBe(-1);
      expect(bpOf(-99, 50)).toBe(-1);
      expect(bpOf(-1, 1)).toBe(-1);
    });

    it('rejects non-integer inputs', () => {
      expect(() => bpOf(100.5, 10)).toThrow(TypeError);
      expect(() => bpOf(100, 1.5)).toThrow(TypeError);
      expect(() => bpOf('100', 10)).toThrow(TypeError);
    });

    it('is exact when the intermediate product exceeds 2^53', () => {
      // 4e15 * 200 = 8e17 > Number.MAX_SAFE_INTEGER, so a Number-based
      // implementation would lose precision; BigInt keeps it exact.
      expect(bpOf(4_000_000_000_000_000, 200)).toBe(80_000_000_000_000);
    });
  });

  describe('mulDivFloor', () => {
    it('computes floor(a * b / c) exactly', () => {
      expect(mulDivFloor(100, 50, 100)).toBe(50);
      expect(mulDivFloor(3, 1, 2)).toBe(1);
      expect(mulDivFloor(-3, 1, 2)).toBe(-2);
      expect(mulDivFloor(1, 1, 3)).toBe(0);
      expect(mulDivFloor(0, 123_456, 7)).toBe(0);
    });

    it('guards divisor and input types', () => {
      expect(() => mulDivFloor(1, 1, 0)).toThrow(RangeError);
      expect(() => mulDivFloor(1.5, 2, 3)).toThrow(TypeError);
      expect(() => mulDivFloor(1, 2.5, 3)).toThrow(TypeError);
      expect(() => mulDivFloor(1, 2, 3.5)).toThrow(TypeError);
    });

    it('uses BigInt so the intermediate product cannot silently overflow', () => {
      const big = 9_007_199_254_740_991; // Number.MAX_SAFE_INTEGER
      expect(mulDivFloor(big, 1, 1)).toBe(big);
      expect(() => mulDivFloor(big, 2, 1)).toThrow(RangeError); // result unsafe
      // Product (big * 1000) / 1000 fits even though big * 1000 does not.
      expect(mulDivFloor(big, 1_000, 1_000)).toBe(big);
    });

    it('rejects unsafe or non-integer operands', () => {
      expect(() => mulDivFloor(Number.MAX_SAFE_INTEGER + 1, 1, 1)).toThrow(RangeError);
      expect(() => mulDivFloor(1, 2, Number.NaN)).toThrow(TypeError);
    });
  });

  describe('floorDiv', () => {
    it('floors toward negative infinity for both divisor signs', () => {
      expect(floorDiv(7, 2)).toBe(3);
      expect(floorDiv(-7, 2)).toBe(-4);
      expect(floorDiv(7, -2)).toBe(-4);
      expect(floorDiv(-7, -2)).toBe(3);
      expect(floorDiv(0, 5)).toBe(0);
    });

    it('guards zero divisor and non-integers', () => {
      expect(() => floorDiv(1, 0)).toThrow(RangeError);
      expect(() => floorDiv(1.5, 1)).toThrow(TypeError);
    });
  });

  describe('bpToPercentString (display only)', () => {
    it('formats basis points as a percentage string', () => {
      expect(bpToPercentString(10)).toBe('0.10%');
      expect(bpToPercentString(200)).toBe('2.00%');
      expect(bpToPercentString(125)).toBe('1.25%');
      expect(bpToPercentString(-50)).toBe('-0.50%');
    });
  });
});
