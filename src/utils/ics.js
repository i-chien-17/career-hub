/**
 * Minimal iCalendar (RFC 5545) writer for one-way export (V0.2 §3.4).
 *
 * Dates and times are written exactly as entered, without timezone
 * conversion: all-day items use VALUE=DATE, timed items use "floating"
 * local times (no TZID, no "Z"), so no calendar app can shift them by a day.
 */
import { addDays } from './date.js'

const CRLF = '\r\n'

/** TEXT value escaping (RFC 5545 §3.3.11). */
export function escapeText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

const encoder = new TextEncoder()

/**
 * Folds a content line to at most 75 octets per physical line (RFC 5545 §3.1).
 * Never splits a UTF-8 character; continuation lines start with one space.
 */
export function foldLine(line) {
  if (encoder.encode(line).length <= 75) return line
  const parts = []
  let current = ''
  let size = 0
  for (const char of line) {
    const charSize = encoder.encode(char).length
    const limit = parts.length === 0 ? 75 : 74 // continuation lines lose one octet to the leading space
    if (size + charSize > limit) {
      parts.push(current)
      current = ''
      size = 0
    }
    current += char
    size += charSize
  }
  parts.push(current)
  return parts.join(`${CRLF} `)
}

/** "2026-12-10" → "20261210" */
export const icsDate = (date) => date.replaceAll('-', '')

/** "2026-12-10", "14:30" → "20261210T143000" (floating local time) */
export const icsDateTime = (date, time) => `${icsDate(date)}T${time.replace(':', '')}00`

/** Date → "20261209T080000Z" (DTSTAMP must be UTC). */
export function icsTimestamp(now) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/**
 * DTSTART / DTEND lines for an entry:
 * - all day: VALUE=DATE, DTEND is the day after the last day (exclusive end).
 * - timed with end time: start and end date-times.
 * - timed without end time, one day: DTSTART only (no duration is invented).
 * - timed without end time, several days: ends at the end of the last day.
 */
export function timeProperties({ startDate, endDate, allDay, startTime, endTime }) {
  const last = endDate ?? startDate
  if (allDay || !startTime) {
    return [`DTSTART;VALUE=DATE:${icsDate(startDate)}`, `DTEND;VALUE=DATE:${icsDate(addDays(last, 1))}`]
  }
  const lines = [`DTSTART:${icsDateTime(startDate, startTime)}`]
  if (endTime) lines.push(`DTEND:${icsDateTime(last, endTime)}`)
  else if (last !== startDate) lines.push(`DTEND:${icsDateTime(addDays(last, 1), '00:00')}`)
  return lines
}

/**
 * @param {{ uid, summary, startDate, endDate?, allDay, startTime?, endTime?,
 *           description?, location?, url?, categories?: string[],
 *           cancelled?: boolean, transparent?: boolean }[]} entries
 * @param {{ now?: Date, calendarName?: string }} options
 * @returns {string} the .ics file content (CRLF line endings)
 */
export function serializeCalendar(entries, { now = new Date(), calendarName = 'Career Hub' } = {}) {
  const stamp = icsTimestamp(now)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Career Hub//Career Hub Calendar Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ]
  for (const entry of entries) {
    lines.push('BEGIN:VEVENT', `UID:${entry.uid}`, `DTSTAMP:${stamp}`, ...timeProperties(entry))
    lines.push(`SUMMARY:${escapeText(entry.summary)}`)
    if (entry.description) lines.push(`DESCRIPTION:${escapeText(entry.description)}`)
    if (entry.location) lines.push(`LOCATION:${escapeText(entry.location)}`)
    if (entry.url) lines.push(`URL:${entry.url}`)
    if (entry.categories?.length) lines.push(`CATEGORIES:${entry.categories.map(escapeText).join(',')}`)
    if (entry.cancelled) lines.push('STATUS:CANCELLED')
    if (entry.transparent) lines.push('TRANSP:TRANSPARENT')
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join(CRLF) + CRLF
}
