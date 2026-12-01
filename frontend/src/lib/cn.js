/**
 * Minimal class-name joiner (no dependency). Falsy values are skipped.
 * Kept deliberately tiny so primitives stay declarative.
 */
export function cn(...values) {
  return values.filter((value) => typeof value === 'string' && value.trim() !== '').join(' ');
}

export default cn;
