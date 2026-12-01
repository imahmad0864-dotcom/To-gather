/**
 * Display formatters (FE-001).
 *
 * The API sends finance as integers (IMPLEMENTATION.md §4):
 *   - money  = USD minor units (cents)
 *   - prices = USD minor units (cents)
 *   - risk   = basis points (bp; 100 bp = 1.00%)
 *   - qty    = scaled integers at instrument precision (default 4 dp)
 * These helpers only convert to display strings; they never compute business values
 * and they never round money for anything other than presentation.
 */

const PLACEHOLDER = '—';
const MINOR_UNITS_PER_MAJOR = 100;
const BASIS_POINTS_PER_PERCENT = 100;

const moneyFormatters = new Map();

function moneyFormatter(currency, signed) {
  const key = `${currency}:${signed ? 'always' : 'auto'}`;
  let formatter = moneyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      signDisplay: signed ? 'always' : 'auto',
    });
    moneyFormatters.set(key, formatter);
  }
  return formatter;
}

/**
 * Format integer minor units (USD cents) as display money.
 * @param {number|null|undefined} cents integer minor units
 * @param {{currency?: string, signed?: boolean}} [options]
 * @returns {string} e.g. 1000000 -> "$10,000.00"
 */
export function formatMoneyCents(cents, options = {}) {
  if (cents === null || cents === undefined) return PLACEHOLDER;
  if (typeof cents !== 'number' || !Number.isFinite(cents) || !Number.isInteger(cents)) {
    throw new TypeError('formatMoneyCents expects integer minor units (cents)');
  }
  const { currency = 'USD', signed = false } = options;
  return moneyFormatter(currency, signed).format(cents / MINOR_UNITS_PER_MAJOR);
}

/**
 * Format integer basis points as a percentage.
 * @param {number|null|undefined} bp basis points (100 = 1.00%)
 * @param {{signed?: boolean, digits?: number}} [options]
 * @returns {string} e.g. 100 -> "1.00%"
 */
export function formatPercentBp(bp, options = {}) {
  if (bp === null || bp === undefined) return PLACEHOLDER;
  if (typeof bp !== 'number' || !Number.isFinite(bp)) {
    throw new TypeError('formatPercentBp expects a number of basis points');
  }
  const { signed = false, digits = 2 } = options;
  // Intl's percent style takes a fraction: 100 bp -> 0.01 -> "1.00%".
  const fraction = bp / (BASIS_POINTS_PER_PERCENT * 100);
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: signed ? 'always' : 'auto',
  }).format(fraction);
}

const UTC_PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function toUtcDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string' && value.trim() !== '') return new Date(value);
  return null;
}

/**
 * Format an instant (ISO string, epoch ms or Date) in UTC. Market data timestamps are
 * always shown in UTC so followers in different time zones see identical values.
 * @param {string|number|Date|null|undefined} value
 * @returns {string} e.g. "2026-01-02 03:04 UTC"
 */
export function formatDateUTC(value) {
  const date = toUtcDate(value);
  if (!date || Number.isNaN(date.getTime())) return PLACEHOLDER;
  const parts = {};
  for (const part of UTC_PARTS.formatToParts(date)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} UTC`;
}

const quantityFormatters = new Map();

function quantityFormatter(precision) {
  let formatter = quantityFormatters.get(precision);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: precision,
      useGrouping: true,
    });
    quantityFormatters.set(precision, formatter);
  }
  return formatter;
}

/**
 * Format a scaled integer quantity at the instrument precision.
 * @param {number|null|undefined} qty scaled integer quantity
 * @param {number} [precision=4] decimal places encoded in `qty`
 * @returns {string} e.g. (15000, 4) -> "1.5"
 */
export function formatScaledQty(qty, precision = 4) {
  if (qty === null || qty === undefined) return PLACEHOLDER;
  if (!Number.isInteger(precision) || precision < 0 || precision > 8) {
    throw new TypeError('formatScaledQty expects precision between 0 and 8');
  }
  if (typeof qty !== 'number' || !Number.isInteger(qty)) {
    throw new TypeError('formatScaledQty expects a scaled integer quantity');
  }
  return quantityFormatter(precision).format(qty / 10 ** precision);
}
