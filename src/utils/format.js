/**
 * Display formatting in the interface language (V0.3 §3.1).
 * Every function takes an optional `locale` and otherwise uses the active one
 * (en → "Dec 10, 2026", zh-TW → "2026年12月10日"). Stored values never change.
 * Calendar dates ("YYYY-MM-DD") are formatted from their components with
 * timeZone UTC, so the shown day never shifts with the viewer's timezone.
 */
import { getActiveLocale, intlLocale, translate } from '../i18n/index.js'
import { isValidDateString } from './date.js'

const formatters = new Map()
/** Cached Intl formatter per (kind, locale). */
function formatter(Kind, locale, options) {
  const key = `${Kind.name}|${locale}|${JSON.stringify(options)}`
  if (!formatters.has(key)) formatters.set(key, new Kind(intlLocale(locale), options))
  return formatters.get(key)
}

const DATE_OPTIONS = { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }
const SHORT_DATE_OPTIONS = { month: 'short', day: 'numeric', timeZone: 'UTC' }
const TIMESTAMP_OPTIONS = { year: 'numeric', month: 'short', day: 'numeric' }

function utcDate(date) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** "2026-12-20" → "Dec 20, 2026" / "2026年12月20日"; empty/invalid → "". */
export function formatDate(date, locale = getActiveLocale()) {
  return isValidDateString(date) ? formatter(Intl.DateTimeFormat, locale, DATE_OPTIONS).format(utcDate(date)) : ''
}

/** "2026-12-20" → "Dec 20" / "12月20日". */
export function formatShortDate(date, locale = getActiveLocale()) {
  return isValidDateString(date) ? formatter(Intl.DateTimeFormat, locale, SHORT_DATE_OPTIONS).format(utcDate(date)) : ''
}

/** ISO timestamp → local calendar date, e.g. "Dec 8, 2026" / "2026年12月8日". */
export function formatTimestamp(iso, locale = getActiveLocale()) {
  const time = Date.parse(iso ?? '')
  return Number.isNaN(time) ? '' : formatter(Intl.DateTimeFormat, locale, TIMESTAMP_OPTIONS).format(new Date(time))
}

/** ISO timestamp → local time of day, e.g. "3:05 PM" / "下午3:05". */
export function formatTimeOfDay(iso, locale = getActiveLocale()) {
  const time = Date.parse(iso ?? '')
  return Number.isNaN(time) ? '' : formatter(Intl.DateTimeFormat, locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(time))
}

/** { year: 2026, month: 12 } → "December 2026" / "2026年12月". */
export function formatMonthYear({ year, month }, locale = getActiveLocale()) {
  return formatter(Intl.DateTimeFormat, locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)))
}

/** Weekday names, Sunday first: [{ short: 'Sun', long: 'Sunday' }, …] / [{ short: '週日', long: '星期日' }, …]. */
export function weekdayNames(locale = getActiveLocale()) {
  const short = formatter(Intl.DateTimeFormat, locale, { weekday: 'short', timeZone: 'UTC' })
  const long = formatter(Intl.DateTimeFormat, locale, { weekday: 'long', timeZone: 'UTC' })
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(Date.UTC(2023, 0, 1 + index))
    return { short: short.format(day), long: long.format(day) }
  })
}

/** 12345.5 → "12,345.5". */
export function formatNumber(value, locale = getActiveLocale()) {
  return Number.isFinite(value) ? formatter(Intl.NumberFormat, locale, {}).format(value) : ''
}

/** Whole days from `from` to `to` (both "YYYY-MM-DD"); negative when `to` is earlier. */
export function daysBetween(from, to) {
  return Math.round((utcDate(to) - utcDate(from)) / 86_400_000)
}

/**
 * Short deadline hint relative to today.
 * @returns {{ label: string, tone: 'danger' | 'warning' | 'neutral' } | null}
 */
export function describeDeadline(deadline, today, locale = getActiveLocale()) {
  if (!isValidDateString(deadline) || !isValidDateString(today)) return null
  const tr = (key, params) => translate(locale, key, params)
  const days = daysBetween(today, deadline)
  if (days < 0) return { label: tr('deadline.overdue', { count: -days }), tone: 'danger' }
  if (days === 0) return { label: tr('deadline.dueToday'), tone: 'warning' }
  if (days === 1) return { label: tr('deadline.dueTomorrow'), tone: 'warning' }
  return { label: tr('deadline.inDays', { count: days }), tone: days <= 14 ? 'warning' : 'neutral' }
}

/** "1 review", "2 reviews". */
export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}

/** ["a","b","c"] → "a, b, and c" / "a、b和c". */
export function joinWithAnd(items, locale = getActiveLocale()) {
  return formatter(Intl.ListFormat, locale, { type: 'conjunction', style: 'long' }).format(items)
}
