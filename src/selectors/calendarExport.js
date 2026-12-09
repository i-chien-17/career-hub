/**
 * Calendar .ics export (V0.2 §3.4, D4, D5, D8, D9): which items go into the
 * file and how each is described. Pure; serialization is in utils/ics.js.
 *
 * Sources: calendar events, enterprise events, opportunity deadlines
 * (deduplicated against manual deadline events exactly like the calendar),
 * and registration deadlines of enterprise events. One entry per source
 * record; UIDs are stable so re-importing updates instead of duplicating.
 */
import {
  ENTERPRISE_EVENT_STATUSES,
  ENTERPRISE_EVENT_TYPES,
  EVENT_TYPES,
  OPPORTUNITY_STATUSES,
  getLabel,
} from '../data/schema.js'
import { addDays, compareDateStrings, daysInMonth, isValidDateString } from '../utils/date.js'
import { formatDate } from '../utils/format.js'
import { buildWorkspaceCalendarItems, itemStatus } from './calendar.js'
import { opportunityLabel } from './opportunities.js'

export const EXPORT_PRESETS = [
  { value: 'this_month', label: 'This Month' },
  { value: 'next_30_days', label: 'Next 30 Days' },
  { value: 'custom', label: 'Custom' },
]

/** { from, to } for a preset. "Next 30 Days" is today plus the following 29 days. */
export function presetRange(preset, today) {
  if (preset === 'next_30_days') return { from: today, to: addDays(today, 29) }
  const [year, month] = today.split('-').map(Number)
  const prefix = today.slice(0, 7)
  return { from: `${prefix}-01`, to: `${prefix}-${String(daysInMonth(year, month)).padStart(2, '0')}` }
}

/** @returns {{ field: 'from' | 'to', message: string } | null} */
export function validateRange(from, to) {
  if (!isValidDateString(from)) return { field: 'from', message: 'Enter a valid start date.' }
  if (!isValidDateString(to)) return { field: 'to', message: 'Enter a valid end date.' }
  if (compareDateStrings(from, to) > 0) return { field: 'to', message: 'End date cannot be earlier than start date.' }
  return null
}

export const exportFileName = (from, to) => `career-hub-calendar-${from}-to-${to}.ics`

/** "Dec 1, 2026 – Dec 31, 2026" */
export const formatRange = (from, to) => (from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`)

const UID_DOMAIN = 'career-hub.local'
const lines = (...parts) => parts.filter(Boolean).join('\n')

function toEntry(item, workspace) {
  const base = {
    startDate: item.startDate,
    endDate: item.endDate,
    allDay: item.allDay,
    startTime: item.startTime,
    endTime: item.endTime,
  }
  const cancelled = itemStatus(item) === 'cancelled'
  const mark = cancelled ? '[Cancelled] ' : ''

  switch (item.kind) {
    case 'event': {
      const { event } = item
      const opportunity = event.relatedOpportunityId && workspace.opportunities.find((o) => o.id === event.relatedOpportunityId)
      return {
        ...base,
        source: 'events',
        uid: `event-${event.id}@${UID_DOMAIN}`,
        summary: `${mark}${event.title}`,
        description: lines(event.description, opportunity && `Related opportunity: ${opportunityLabel(opportunity)}`),
        location: event.location,
        url: event.sourceUrl,
        categories: ['Career Hub', getLabel(EVENT_TYPES, event.type)],
        cancelled,
      }
    }
    case 'enterprise': {
      const e = item.enterpriseEvent
      return {
        ...base,
        source: 'enterprise',
        uid: `enterprise-${e.id}@${UID_DOMAIN}`,
        summary: `${mark}${e.title}`,
        description: lines(
          e.organizer && `Organizer: ${e.organizer}`,
          `Status: ${getLabel(ENTERPRISE_EVENT_STATUSES, e.status)}`,
          e.registrationDeadline && `Registration deadline: ${formatDate(e.registrationDeadline)}`,
          e.notes,
        ),
        location: e.location,
        url: e.sourceUrl,
        categories: ['Career Hub', 'Enterprise event', getLabel(ENTERPRISE_EVENT_TYPES, e.type)],
        cancelled,
      }
    }
    case 'deadline': {
      const { deadline } = item
      const opportunity = workspace.opportunities.find((o) => o.id === deadline.opportunityId)
      return {
        ...base,
        source: 'deadlines',
        uid: `deadline-${deadline.opportunityId}@${UID_DOMAIN}`,
        summary: `${deadline.isTerminal ? '[Closed] ' : ''}Deadline: ${deadline.title}`,
        description: `Application deadline from Career Hub. Status: ${getLabel(OPPORTUNITY_STATUSES, deadline.status)}`,
        url: opportunity?.jobUrl,
        categories: ['Career Hub', 'Opportunity deadline'],
        transparent: true,
      }
    }
    default: {
      const { registration } = item
      const e = workspace.enterpriseEvents.find((x) => x.id === registration.eventId)
      return {
        ...base,
        source: 'registrations',
        uid: `registration-${registration.eventId}@${UID_DOMAIN}`,
        summary: `Registration deadline: ${registration.title}`,
        description: lines(e?.organizer && `Organizer: ${e.organizer}`, `Event starts ${formatDate(e?.startDate)}`),
        url: e?.sourceUrl,
        categories: ['Career Hub', 'Registration deadline'],
        transparent: true,
      }
    }
  }
}

/**
 * Entries to export for [from, to] (inclusive). Multi-day items count when
 * they overlap the range. Cancelled events only with includeCancelled (D5);
 * deadlines of closed opportunities only with includeClosed (D8).
 * Sorted by start date, then all-day first, then time, then title.
 */
export function buildExportEntries(workspace, { from, to, includeCancelled = false, includeClosed = false }) {
  return buildWorkspaceCalendarItems(workspace)
    .filter((item) => compareDateStrings(item.endDate, from) >= 0 && compareDateStrings(item.startDate, to) <= 0)
    .filter((item) => {
      if (item.kind === 'deadline') return includeClosed || !item.deadline.isTerminal
      if (item.kind === 'registration') return true
      return includeCancelled || itemStatus(item) !== 'cancelled'
    })
    .sort(
      (a, b) =>
        compareDateStrings(a.startDate, b.startDate) ||
        Number(!a.allDay) - Number(!b.allDay) ||
        compareDateStrings(a.startTime ?? '', b.startTime ?? '') ||
        a.title.localeCompare(b.title),
    )
    .map((item) => toEntry(item, workspace))
}

export const EXPORT_SOURCES = [
  { key: 'events', singular: 'calendar event', plural: 'calendar events' },
  { key: 'enterprise', singular: 'enterprise event', plural: 'enterprise events' },
  { key: 'deadlines', singular: 'opportunity deadline', plural: 'opportunity deadlines' },
  { key: 'registrations', singular: 'registration deadline', plural: 'registration deadlines' },
]

/** { events, enterprise, deadlines, registrations, total } */
export function countBySource(entries) {
  const counts = Object.fromEntries(EXPORT_SOURCES.map(({ key }) => [key, 0]))
  for (const entry of entries) counts[entry.source] += 1
  return { ...counts, total: entries.length }
}
