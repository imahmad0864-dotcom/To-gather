/**
 * Validation helpers (FE-001 placeholder).
 *
 * Risk per trade is 0.1%–2% (specs/REQUIREMENTS.md §4). The API expects integer basis
 * points (10–200). These helpers are used by the copy-settings ticket (FE-601); they
 * are pure and intentionally framework-free. The server remains authoritative.
 */

export const RISK_BP = Object.freeze({ min: 10, max: 200 });
export const RISK_PERCENT = Object.freeze({ min: 0.1, max: 2 });

export function percentToBp(percent) {
  const numeric = typeof percent === 'string' ? Number(percent) : percent;
  if (typeof numeric !== 'number' || !Number.isFinite(numeric)) return null;
  return Math.round(numeric * 100);
}

export function bpToPercent(bp) {
  if (typeof bp !== 'number' || !Number.isFinite(bp)) return null;
  return bp / 100;
}

/**
 * Validate a risk percentage typed by a follower.
 * @param {string|number} value percent as entered (e.g. "1.25")
 * @returns {{valid: boolean, bp: number|null, message: string|null, empty: boolean}}
 */
export function validateRiskPercent(value) {
  const isEmpty = value === '' || value === null || value === undefined;
  if (isEmpty) {
    return { valid: false, empty: true, bp: null, message: 'Enter a risk percent' };
  }
  const bp = percentToBp(value);
  if (bp === null) {
    return { valid: false, empty: false, bp: null, message: 'Risk percent must be a number' };
  }
  if (bp < RISK_BP.min || bp > RISK_BP.max) {
    return {
      valid: false,
      empty: false,
      bp,
      message: `Risk percent must be between ${RISK_PERCENT.min}% and ${RISK_PERCENT.max}%`,
    };
  }
  return { valid: true, empty: false, bp, message: null };
}
