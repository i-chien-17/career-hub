/**
 * Display formatting (UI language: English, en-US).
 * Calendar dates ("YYYY-MM-DD") are formatted from their components with
 * timeZone UTC, so the shown day never shifts with the viewer's timezone.
 */
import { isValidDateString } from './date.js'

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
const SHORT_DATE_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const TIMESTAMP_FORMAT = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

function utcDate(date) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** "2026-12-20" → "Dec 20, 2026"; empty/invalid → "". */
export function formatDate(date) {
  return isValidDateString(date) ? DATE_FORMAT.format(utcDate(date)) : ''
}

/** "2026-12-20" → "Dec 20". */
export function formatShortDate(date) {
  return isValidDateString(date) ? SHORT_DATE_FORMAT.format(utcDate(date)) : ''
}

/** ISO timestamp → local calendar date, e.g. "Dec 8, 2026". */
export function formatTimestamp(iso) {
  const time = Date.parse(iso ?? '')
  return Number.isNaN(time) ? '' : TIMESTAMP_FORMAT.format(new Date(time))
}

/** Whole days from `from` to `to` (both "YYYY-MM-DD"); negative when `to` is earlier. */
export function daysBetween(from, to) {
  return Math.round((utcDate(to) - utcDate(from)) / 86_400_000)
}

/**
 * Short deadline hint relative to today.
 * @returns {{ label: string, tone: 'danger' | 'warning' | 'neutral' } | null}
 */
export function describeDeadline(deadline, today) {
  if (!isValidDateString(deadline) || !isValidDateString(today)) return null
  const days = daysBetween(today, deadline)
  if (days < 0) return { label: days === -1 ? 'Overdue by 1 day' : `Overdue by ${-days} days`, tone: 'danger' }
  if (days === 0) return { label: 'Due today', tone: 'warning' }
  if (days === 1) return { label: 'Due tomorrow', tone: 'warning' }
  if (days <= 14) return { label: `In ${days} days`, tone: 'warning' }
  return { label: `In ${days} days`, tone: 'neutral' }
}

/** "1 review", "2 reviews". */
export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}

/** ["a"] → "a"; ["a","b"] → "a and b"; ["a","b","c"] → "a, b, and c". */
export function joinWithAnd(items) {
  if (items.length <= 1) return items[0] ?? ''
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`
}
