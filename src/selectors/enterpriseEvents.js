/**
 * Enterprise Events list logic (pure, V0.2 §3.3): URL query, filters,
 * ordering, and display helpers. Dates are "YYYY-MM-DD" strings.
 */
import { ENTERPRISE_EVENT_STATUSES, ENTERPRISE_EVENT_TYPES } from '../data/schema.js'
import { compareDateStrings, isValidDateString } from '../utils/date.js'
import { describeDeadline, formatDate } from '../utils/format.js'
import { option, t } from '../i18n/index.js'

export const WHEN_FILTERS = [option('upcoming', 'lists.whenFilter.upcoming'), option('past', 'lists.whenFilter.past')]

export const DEFAULT_EVENT_QUERY = { q: '', type: '', status: '', organizer: '', when: '' }

const allowed = (list) => new Set(list.map((item) => item.value))
const VALID = {
  type: allowed(ENTERPRISE_EVENT_TYPES),
  status: allowed(ENTERPRISE_EVENT_STATUSES),
  when: allowed(WHEN_FILTERS),
}

/** URL params → query. Unknown enum values are ignored; organizer is free text. */
export function parseEventQuery(params) {
  const query = { ...DEFAULT_EVENT_QUERY, q: params.get('q') ?? '', organizer: params.get('organizer') ?? '' }
  for (const key of ['type', 'status', 'when']) {
    const value = params.get(key)
    if (value && VALID[key].has(value)) query[key] = value
  }
  return query
}

/** Query → URL search params, omitting defaults. */
export function toEventSearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_EVENT_QUERY[key]) params.set(key, value)
  }
  return params
}

export function hasActiveEventFilters(query) {
  return Boolean(query.q.trim() || query.type || query.status || query.organizer || query.when)
}

const fold = (text) => (text ?? '').trim().toLocaleLowerCase()

/** Last day of the event (the start date for one-day events). */
export function eventEndDate(event) {
  return event.endDate && compareDateStrings(event.endDate, event.startDate) > 0 ? event.endDate : event.startDate
}

/** Past = its last day is before today. An event running today is ongoing. */
export const isPastEvent = (event, today) => compareDateStrings(eventEndDate(event), today) < 0

/**
 * Search matches title, organizer, location, notes, and tags (every term
 * must match). Organizer filter is case-insensitive exact match.
 */
export function filterEnterpriseEvents(events, query, today) {
  const terms = fold(query.q).split(/\s+/).filter(Boolean)
  const organizer = fold(query.organizer)
  return events.filter((event) => {
    if (query.type && event.type !== query.type) return false
    if (query.status && event.status !== query.status) return false
    if (organizer && fold(event.organizer) !== organizer) return false
    if (query.when === 'upcoming' && isPastEvent(event, today)) return false
    if (query.when === 'past' && !isPastEvent(event, today)) return false
    if (terms.length) {
      const haystack = fold([event.title, event.organizer, event.location, event.notes, ...event.tags].join(' '))
      if (!terms.every((term) => haystack.includes(term))) return false
    }
    return true
  })
}

const byStart = (a, b) =>
  compareDateStrings(a.startDate, b.startDate) ||
  Number(!a.allDay) - Number(!b.allDay) ||
  compareDateStrings((a.allDay ? '' : a.startTime) ?? '', (b.allDay ? '' : b.startTime) ?? '') ||
  a.title.localeCompare(b.title)

/**
 * Upcoming and ongoing first (soonest first), then past events (most
 * recent first). Within a day: all-day before timed, then time, then title.
 */
export function sortEnterpriseEvents(events, today) {
  const upcoming = events.filter((event) => !isPastEvent(event, today)).sort(byStart)
  const past = events.filter((event) => isPastEvent(event, today)).sort((a, b) => -byStart(a, b))
  return [...upcoming, ...past]
}

/** Distinct organizers (case-insensitive, first spelling kept), sorted. */
export function listOrganizers(events) {
  const seen = new Map()
  for (const event of events) {
    const name = (event.organizer ?? '').trim()
    if (name && !seen.has(fold(name))) seen.set(fold(name), name)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
}

/** "Dec 10, 2026" or "Dec 30, 2026 – Jan 2, 2027". */
export function formatEventDates(event) {
  const end = eventEndDate(event)
  return end === event.startDate ? formatDate(event.startDate) : `${formatDate(event.startDate)} – ${formatDate(end)}`
}

/** "All day", "14:00", or "14:00–15:30". */
export function formatEventTime(event) {
  if (event.allDay || !event.startTime) return t('time.allDay')
  return event.endTime ? `${event.startTime}–${event.endTime}` : event.startTime
}

/**
 * Registration deadline hint. Only a "saved" event still needs to register,
 * so only then is urgency shown; otherwise just the date. A passed
 * registration deadline reads "Registration closed", not "Overdue".
 * @returns {{ date: string, label: string, hint: { label, tone } | null } | null}
 */
export function describeRegistration(event, today) {
  if (!isValidDateString(event.registrationDeadline)) return null
  let hint = event.status === 'saved' ? describeDeadline(event.registrationDeadline, today) : null
  if (hint && compareDateStrings(event.registrationDeadline, today) < 0) hint = { label: t('time.registrationClosed'), tone: 'neutral' }
  return { date: event.registrationDeadline, label: formatDate(event.registrationDeadline), hint }
}
