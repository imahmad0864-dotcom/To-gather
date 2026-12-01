/**
 * Integer-only money math.
 *
 * Conventions (see IMPLEMENTATION.md §4):
 *  - cash and prices are integer USD cents;
 *  - risk percentages are integer basis points (100 bp = 1%);
 *  - quantities are integer scaled units.
 *
 * Floating-point arithmetic is never allowed on persisted finance values. Every
 * helper validates its inputs and refuses non-integers. Intermediate products
 * are computed with BigInt so results stay exact beyond 2^53; the final value
 * must fit in a safe integer.
 *
 * Negative amounts are allowed (P/L, adjustments) and every division floors
 * toward -infinity, which is the conservative direction for money owed.
 */

function assertInteger(value, name) {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError(`${name} must be an integer (no floating point), received ${String(value)}`);
  }
}

function assertSafeInteger(value, name) {
  assertInteger(value, name);
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} must be a safe integer, received ${String(value)}`);
  }
}

/** BigInt floor division (rounds toward -infinity, unlike BigInt `/` truncation). */
function floorDivBig(numerator, denominator) {
  if (denominator === 0n) {
    throw new RangeError('Division by zero');
  }
  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder !== 0n && (remainder < 0n) !== (denominator < 0n)) {
    quotient -= 1n;
  }
  return quotient;
}

/**
 * Floor division of two safe integers: `floor(a / b)`, including negatives.
 * Throws on non-integers and on a zero divisor.
 */
export function floorDiv(a, b) {
  assertSafeInteger(a, 'a');
  assertSafeInteger(b, 'b');
  if (b === 0) {
    throw new RangeError('floorDiv: divisor must not be zero');
  }
  const result = Number(floorDivBig(BigInt(a), BigInt(b)));
  if (!Number.isSafeInteger(result)) {
    throw new RangeError('floorDiv: result exceeds safe integer range');
  }
  return result;
}

/**
 * Exact `floor(a * b / c)` for safe integers. Use for any scaled-integer
 * multiplication (quantity x price, amount x basis points) where the
 * intermediate product may exceed Number.MAX_SAFE_INTEGER.
 */
export function mulDivFloor(a, b, c) {
  assertSafeInteger(a, 'a');
  assertSafeInteger(b, 'b');
  assertSafeInteger(c, 'c');
  if (c === 0) {
    throw new RangeError('mulDivFloor: divisor must not be zero');
  }
  const result = floorDivBig(BigInt(a) * BigInt(b), BigInt(c));
  const asNumber = Number(result);
  if (!Number.isSafeInteger(asNumber)) {
    throw new RangeError('mulDivFloor: result exceeds safe integer range');
  }
  return asNumber;
}

/**
 * Sum integer cents. Accepts varargs or a single array. The accumulator is a
 * BigInt, so intermediate sums cannot silently lose precision.
 */
export function sumCents(...amounts) {
  const values = amounts.length === 1 && Array.isArray(amounts[0]) ? amounts[0] : amounts;
  let total = 0n;
  for (const [index, value] of values.entries()) {
    assertSafeInteger(value, `amounts[${index}]`);
    total += BigInt(value);
  }
  const asNumber = Number(total);
  if (!Number.isSafeInteger(asNumber)) {
    throw new RangeError('sumCents: total exceeds safe integer range');
  }
  return asNumber;
}

/**
 * Apply basis points to an amount of cents: `floor(amountCents * bp / 10000)`.
 * Example: bpOf(1_000_000, 100) === 10_000 cents (1% of $10,000).
 */
export function bpOf(amountCents, basisPoints) {
  assertSafeInteger(amountCents, 'amountCents');
  assertSafeInteger(basisPoints, 'basisPoints');
  return mulDivFloor(amountCents, basisPoints, 10_000);
}

/** Convert basis points to a percentage for display only (never persisted). */
export function bpToPercentString(basisPoints) {
  assertInteger(basisPoints, 'basisPoints');
  const sign = basisPoints < 0 ? '-' : '';
  const absolute = Math.abs(basisPoints);
  return `${sign}${Math.trunc(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}%`;
}
