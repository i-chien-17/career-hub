/**
 * Date helpers (pure). 02 §B2:
 * - user-entered dates are local calendar values "YYYY-MM-DD" (no timezone);
 * - times are "HH:mm" (24-hour, local);
 * - system timestamps are ISO 8601 UTC from toISOString().
 * Never parse "YYYY-MM-DD" with `new Date(string)` — it is read as UTC.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/
const ISO_TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/

const pad = (n) => String(n).padStart(2, '0')

/**
 * Today's local calendar date as "YYYY-MM-DD".
 * @param {Date} [now]
 */
export function getLocalToday(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** True for a real calendar date in "YYYY-MM-DD" form (rejects 2026-02-30). */
export function isValidDateString(value) {
  if (typeof value !== 'string') return false
  const match = DATE_RE.exec(value)
  if (!match) return false
  const [, y, m, d] = match.map(Number)
  if (m < 1 || m > 12 || d < 1) return false
  return d <= daysInMonth(y, m)
}

/** True for "HH:mm" between 00:00 and 23:59. */
export function isValidTimeString(value) {
  return typeof value === 'string' && TIME_RE.test(value)
}

/** True for an ISO 8601 UTC timestamp such as Date#toISOString() produces. */
export function isValidIsoTimestamp(value) {
  return typeof value === 'string' && ISO_TIMESTAMP_RE.test(value) && !Number.isNaN(Date.parse(value))
}

/** @param {number} year @param {number} month 1–12 */
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/**
 * Adds whole days to a "YYYY-MM-DD" date. Uses UTC arithmetic on calendar
 * components, so DST and the local timezone cannot shift the result.
 * @param {string} date
 * @param {number} days may be negative
 * @returns {string}
 */
export function addDays(date, days) {
  if (!isValidDateString(date)) throw new Error(`Invalid date: ${date}`)
  const [y, m, d] = date.split('-').map(Number)
  const result = new Date(Date.UTC(y, m - 1, d + days))
  return `${result.getUTCFullYear()}-${pad(result.getUTCMonth() + 1)}-${pad(result.getUTCDate())}`
}

/**
 * Compares two "YYYY-MM-DD" (or two "HH:mm") strings. Returns <0, 0, >0.
 * Valid values of these fixed-width formats sort correctly as strings.
 */
export function compareDateStrings(a, b) {
  if (a === b) return 0
  return a < b ? -1 : 1
}

/** ISO timestamp for "now" (system fields). */
export function nowIso(now = new Date()) {
  return now.toISOString()
}
