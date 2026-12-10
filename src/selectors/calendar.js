/**
 * Career Calendar logic (pure): month grid, derived deadlines with dedup
 * (02 §B13), day placement of multi-day items, agenda (03 §3.5).
 * All dates are "YYYY-MM-DD" strings; no Date objects in local time are used,
 * so the viewer's timezone can never shift a day.
 */
import { isTerminalStatus } from '../data/schema.js'
import { addDays, compareDateStrings, isValidDateString } from '../utils/date.js'
import { formatMonthYear } from '../utils/format.js'
import { chatTitle } from './coffeeChats.js'
import { opportunityLabel } from './opportunities.js'
import { t } from '../i18n/index.js'

const pad = (n) => String(n).padStart(2, '0')

/* ---------------- months ---------------- */

/** "2026-12" → { year: 2026, month: 12 }; invalid → null. */
export function parseMonth(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? '')
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  return month >= 1 && month <= 12 && year >= 1000 ? { year, month } : null
}

export const formatMonthParam = ({ year, month }) => `${year}-${pad(month)}`

/** Month containing a "YYYY-MM-DD" date. */
export const monthOf = (date) => ({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) })

/** Moves by whole months across year boundaries. */
export function shiftMonth({ year, month }, delta) {
  const index = year * 12 + (month - 1) + delta
  return { year: Math.floor(index / 12), month: (index % 12) + 1 }
}

/** { 2026, 12 } → "December 2026" / "2026年12月" (active language). */
export const formatMonthLabel = (month) => formatMonthYear(month)

/** 0 = Sunday … 6 = Saturday, for a "YYYY-MM-DD" date. */
export function weekdayOf(date) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

/**
 * Weeks (Sunday first) covering the whole month, padded with days from the
 * adjacent months: 4–6 rows of 7 days.
 * @returns {{ date: string, inMonth: boolean }[][]}
 */
export function buildMonthGrid({ year, month }) {
  const first = `${year}-${pad(month)}-01`
  const nextFirst = (() => {
    const next = shiftMonth({ year, month }, 1)
    return `${next.year}-${pad(next.month)}-01`
  })()
  let cursor = addDays(first, -weekdayOf(first))
  const weeks = []
  while (compareDateStrings(cursor, nextFirst) < 0) {
    const week = []
    for (let i = 0; i < 7; i += 1) {
      week.push({ date: cursor, inMonth: cursor.slice(0, 7) === first.slice(0, 7) })
      cursor = addDays(cursor, 1)
    }
    weeks.push(week)
  }
  return weeks
}

/* ---------------- items ---------------- */

/**
 * Derived deadline items (02 §B13), one per opportunity with a deadline,
 * hidden when a non-cancelled manual "deadline" event for the same
 * opportunity starts on the same date.
 */
export function deriveDeadlineItems(opportunities, events) {
  const manual = new Set(
    events
      .filter((e) => e.type === 'deadline' && e.status !== 'cancelled' && e.relatedOpportunityId)
      .map((e) => `${e.relatedOpportunityId}|${e.startDate}`),
  )
  return opportunities
    .filter((o) => isValidDateString(o.deadline) && !manual.has(`${o.id}|${o.deadline}`))
    .map((o) => ({
      source: 'opportunity',
      opportunityId: o.id,
      date: o.deadline,
      title: opportunityLabel(o),
      status: o.status,
      isTerminal: isTerminalStatus(o.status),
    }))
}

/**
 * Registration deadlines of enterprise events (V0.2 D9): read-only derived
 * items. Cancelled events have none. `isDone` (already registered, attended)
 * mutes the item and keeps it out of the agenda, like closed deadlines.
 */
export function deriveRegistrationItems(enterpriseEvents) {
  return enterpriseEvents
    .filter((e) => e.status !== 'cancelled' && isValidDateString(e.registrationDeadline))
    .map((e) => ({
      source: 'registration',
      eventId: e.id,
      date: e.registrationDeadline,
      title: e.title,
      status: e.status,
      isDone: e.status !== 'saved',
    }))
}

/**
 * Coffee chats with a meeting date (V0.3 §3.4 E, D12): read-only derived
 * items, never copied into calendarEvents. Cancelled chats are kept here so
 * the agenda's "Show cancelled" and the .ics option can include them; the
 * month grid leaves them out (see isHiddenOnGrid).
 */
export function deriveCoffeeChatItems(coffeeChats) {
  return coffeeChats
    .filter((chat) => isValidDateString(chat.meetingDate))
    .map((chat) => ({
      source: 'coffeeChat',
      chatId: chat.id,
      date: chat.meetingDate,
      time: chat.meetingTime || null,
      title: chatTitle(chat),
      status: chat.status,
    }))
}

const spanOf = (record) => ({
  startDate: record.startDate,
  endDate: record.endDate && compareDateStrings(record.endDate, record.startDate) > 0 ? record.endDate : record.startDate,
  allDay: record.allDay,
  startTime: record.allDay ? null : record.startTime,
  endTime: record.allDay ? null : record.endTime,
})

const oneDay = (date) => ({ startDate: date, endDate: date, allDay: true, startTime: null, endTime: null })

/**
 * Common shape for the grid and agenda:
 * { key, kind, title, startDate, endDate, allDay, startTime, endTime, … }
 *   kind 'event'        → calendar event (event)
 *   kind 'deadline'     → derived opportunity deadline (deadline)
 *   kind 'enterprise'   → enterprise event projected read-only (enterpriseEvent, V0.2 §3.3)
 *   kind 'registration' → derived registration deadline (registration, D9)
 *   kind 'coffeeChat'   → coffee chat projected read-only (coffeeChat, V0.3 §3.4 E)
 * Enterprise events and coffee chats are never copied into calendarEvents.
 */
export function toCalendarItems(events, deadlines, enterpriseEvents = [], registrations = [], coffeeChats = []) {
  return [
    ...events.map((event) => ({ key: `event:${event.id}`, kind: 'event', title: event.title, ...spanOf(event), event })),
    ...deadlines.map((deadline) => ({
      key: `deadline:${deadline.opportunityId}`,
      kind: 'deadline',
      title: deadline.title,
      ...oneDay(deadline.date),
      deadline,
    })),
    ...enterpriseEvents.map((enterpriseEvent) => ({
      key: `enterprise:${enterpriseEvent.id}`,
      kind: 'enterprise',
      title: enterpriseEvent.title,
      ...spanOf(enterpriseEvent),
      enterpriseEvent,
    })),
    ...registrations.map((registration) => ({
      key: `registration:${registration.eventId}`,
      kind: 'registration',
      title: registration.title,
      ...oneDay(registration.date),
      registration,
    })),
    ...coffeeChats.map((coffeeChat) => ({
      key: `coffeeChat:${coffeeChat.chatId}`,
      kind: 'coffeeChat',
      title: coffeeChat.title,
      startDate: coffeeChat.date,
      endDate: coffeeChat.date,
      allDay: !coffeeChat.time,
      startTime: coffeeChat.time,
      endTime: null,
      coffeeChat,
    })),
  ]
}

/** All calendar items of a workspace: events, opportunity deadlines, enterprise events, registrations, coffee chats. */
export function buildWorkspaceCalendarItems(workspace) {
  const events = workspace.calendarEvents
  const enterprise = workspace.enterpriseEvents ?? []
  return toCalendarItems(
    events,
    deriveDeadlineItems(workspace.opportunities, events),
    enterprise,
    deriveRegistrationItems(enterprise),
    deriveCoffeeChatItems(workspace.coffeeChats ?? []),
  )
}

/** Cancelled coffee chats stay off the month grid (§3.4 E); other cancelled items show struck through. */
export const isHiddenOnGrid = (item) => item.kind === 'coffeeChat' && item.coffeeChat.status === 'cancelled'

/** Sort: start date, then all-day before timed, then start time, then title (03 §3.5, 02 §B10). */
export function compareItems(a, b) {
  return (
    compareDateStrings(a.startDate, b.startDate) ||
    Number(!a.allDay) - Number(!b.allDay) ||
    compareDateStrings(a.startTime ?? '', b.startTime ?? '') ||
    a.title.localeCompare(b.title)
  )
}

/**
 * Places items on every day they span within [from, to] (inclusive).
 * Each placement notes whether the day is the item's first / last day.
 * @returns {Map<string, { item, isStart: boolean, isEnd: boolean }[]>}
 */
export function placeItemsByDay(items, from, to) {
  const byDay = new Map()
  for (const item of [...items].sort(compareItems)) {
    if (compareDateStrings(item.endDate, from) < 0 || compareDateStrings(item.startDate, to) > 0) continue
    let day = compareDateStrings(item.startDate, from) < 0 ? from : item.startDate
    const last = compareDateStrings(item.endDate, to) > 0 ? to : item.endDate
    while (compareDateStrings(day, last) <= 0) {
      if (!byDay.has(day)) byDay.set(day, [])
      byDay.get(day).push({ item, isStart: day === item.startDate, isEnd: day === item.endDate })
      day = addDays(day, 1)
    }
  }
  return byDay
}

/**
 * Upcoming agenda (03 §3.5, 02 §B13): items still running today or later.
 * Cancelled events (calendar and enterprise) are excluded unless
 * includeCancelled; terminal-status derived deadlines and registration
 * deadlines that are done are always excluded.
 */
export function buildAgenda(items, today, { includeCancelled = false } = {}) {
  return items
    .filter((item) => compareDateStrings(item.endDate, today) >= 0)
    .filter((item) => {
      if (item.kind === 'deadline') return !item.deadline.isTerminal
      if (item.kind === 'registration') return !item.registration.isDone
      return includeCancelled || itemStatus(item) !== 'cancelled'
    })
    .sort(compareItems)
}

/** Status of the record behind an item (null for derived opportunity deadlines). */
export function itemStatus(item) {
  if (item.kind === 'event') return item.event.status
  if (item.kind === 'enterprise') return item.enterpriseEvent.status
  if (item.kind === 'registration') return item.registration.status
  if (item.kind === 'coffeeChat') return item.coffeeChat.status
  return null
}

/** "All day", "10:00", or "10:00–11:30". */
export function formatItemTime(item) {
  if (item.allDay || !item.startTime) return t('time.allDay')
  return item.endTime ? `${item.startTime}–${item.endTime}` : item.startTime
}
