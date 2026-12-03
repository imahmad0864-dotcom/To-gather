/**
 * Validation helpers.
 *
 * Auth rules (FE-101) mirror the server (password 8–72, email shape, name ≤ 80);
 * the server remains authoritative. Risk per trade is 0.1%–2%
 * (specs/REQUIREMENTS.md §4); the API expects integer basis points (10–200).
 * These helpers are pure and intentionally framework-free.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_LENGTH = Object.freeze({ min: 8, max: 72 });
export const NAME_MAX_LENGTH = 80;

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? '').trim());
}

/** @returns {string|null} an error message, or null when valid */
export function validateEmail(value) {
  const trimmed = String(value ?? '').trim();
  if (trimmed === '') return 'Enter your email';
  if (!isValidEmail(trimmed)) return 'Enter a valid email address';
  return null;
}

/** @returns {string|null} an error message, or null when valid */
export function validatePassword(
  value,
  { min = PASSWORD_LENGTH.min, max = PASSWORD_LENGTH.max } = {},
) {
  const password = String(value ?? '');
  if (password === '') return 'Enter your password';
  if (password.length < min) return `Password must be at least ${min} characters`;
  if (password.length > max) return `Password must be at most ${max} characters`;
  return null;
}

/** @returns {string|null} an error message, or null when valid */
export function validateName(value) {
  const name = String(value ?? '').trim();
  if (name === '') return 'Enter your name';
  if (name.length > NAME_MAX_LENGTH) return `Name must be at most ${NAME_MAX_LENGTH} characters`;
  return null;
}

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
