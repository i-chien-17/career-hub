import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { validateWorkspace } from '../data/validators.js'
import { createRecord, deleteRecord, updateRecord } from '../data/workspaceOps.js'
import { buildAgenda, buildWorkspaceCalendarItems, deriveRegistrationItems, placeItemsByDay } from './calendar.js'
import {
  DEFAULT_EVENT_QUERY,
  describeRegistration,
  filterEnterpriseEvents,
  formatEventDates,
  formatEventTime,
  hasActiveEventFilters,
  isPastEvent,
  listOrganizers,
  parseEventQuery,
  sortEnterpriseEvents,
  toEventSearchParams,
} from './enterpriseEvents.js'

const TODAY = '2026-12-10'
const ev = (id, overrides) => ({
  id,
  title: `Event ${id}`,
  organizer: '',
  type: 'workshop',
  sourceUrl: null,
  location: '',
  startDate: '2026-12-20',
  endDate: null,
  allDay: true,
  startTime: null,
  endTime: null,
  registrationDeadline: null,
  status: 'saved',
  notes: '',
  tags: [],
  ...overrides,
})

describe('query', () => {
  it('parses valid values, ignores unknown ones, and omits defaults when serializing', () => {
    const params = new URLSearchParams('q=fair&type=career_fair&status=bogus&organizer=Acme&when=past')
    const query = parseEventQuery(params)
    expect(query).toEqual({ q: 'fair', type: 'career_fair', status: '', organizer: 'Acme', when: 'past' })
    expect(toEventSearchParams(query).toString()).toBe('q=fair&type=career_fair&organizer=Acme&when=past')
    expect(hasActiveEventFilters(DEFAULT_EVENT_QUERY)).toBe(false)
    expect(hasActiveEventFilters({ ...DEFAULT_EVENT_QUERY, organizer: 'Acme' })).toBe(true)
  })
})

describe('filter and sort', () => {
  const events = [
    ev('past', { startDate: '2026-12-01', organizer: 'Acme', type: 'career_fair' }),
    ev('older', { startDate: '2026-11-01' }),
    ev('ongoing', { startDate: '2026-12-08', endDate: '2026-12-12', organizer: 'acme ', tags: ['finance'] }),
    ev('timed', { startDate: '2026-12-20', allDay: false, startTime: '09:00', status: 'registered' }),
    ev('allday', { startDate: '2026-12-20', location: 'Online', notes: 'Bring a CV' }),
  ]
  const ids = (list) => list.map((e) => e.id)

  it('treats an event running today as not past', () => {
    expect(isPastEvent(events[2], TODAY)).toBe(false)
    expect(isPastEvent(events[0], TODAY)).toBe(true)
  })

  it('filters by date, organizer (case-insensitive), type, status, and search', () => {
    const run = (changes) => ids(filterEnterpriseEvents(events, { ...DEFAULT_EVENT_QUERY, ...changes }, TODAY))
    expect(run({ when: 'upcoming' })).toEqual(['ongoing', 'timed', 'allday'])
    expect(run({ when: 'past' })).toEqual(['past', 'older'])
    expect(run({ organizer: 'ACME' })).toEqual(['past', 'ongoing'])
    expect(run({ type: 'career_fair' })).toEqual(['past'])
    expect(run({ status: 'registered' })).toEqual(['timed'])
    expect(run({ q: 'online cv' })).toEqual(['allday'])
    expect(run({ q: 'finance' })).toEqual(['ongoing'])
  })

  it('lists upcoming soonest first (all-day before timed), then past most recent first', () => {
    expect(ids(sortEnterpriseEvents(events, TODAY))).toEqual(['ongoing', 'allday', 'timed', 'past', 'older'])
  })

  it('lists distinct organizers', () => {
    expect(listOrganizers(events)).toEqual(['Acme'])
  })
})

describe('display helpers', () => {
  it('formats dates and times', () => {
    expect(formatEventDates(ev('a', { startDate: '2026-12-30', endDate: '2027-01-02' }))).toBe('Dec 30, 2026 – Jan 2, 2027')
    expect(formatEventDates(ev('a', { endDate: '2026-12-20' }))).toBe('Dec 20, 2026')
    expect(formatEventTime(ev('a'))).toBe('All day')
    expect(formatEventTime(ev('a', { allDay: false, startTime: '14:00', endTime: '15:30' }))).toBe('14:00–15:30')
  })

  it('shows registration urgency only while the event is saved', () => {
    expect(describeRegistration(ev('a'), TODAY)).toBeNull()
    expect(describeRegistration(ev('a', { registrationDeadline: '2026-12-12' }), TODAY).hint).toEqual({ label: 'In 2 days', tone: 'warning' })
    expect(describeRegistration(ev('a', { registrationDeadline: '2026-12-09' }), TODAY).hint).toEqual({ label: 'Registration closed', tone: 'neutral' })
    expect(describeRegistration(ev('a', { registrationDeadline: '2026-12-12', status: 'registered' }), TODAY).hint).toBeNull()
  })
})

describe('calendar projection (V0.2 §3.3, D9)', () => {
  it('derives registration deadlines except for cancelled events', () => {
    const items = deriveRegistrationItems([
      ev('a', { registrationDeadline: '2026-12-15' }),
      ev('b', { registrationDeadline: '2026-12-15', status: 'cancelled' }),
      ev('c', { registrationDeadline: '2026-12-15', status: 'registered' }),
      ev('d'),
    ])
    expect(items.map((i) => [i.eventId, i.isDone])).toEqual([
      ['a', false],
      ['c', true],
    ])
  })

  it('keeps done registrations and cancelled events out of the agenda by default', () => {
    const ws = {
      ...createEmptyWorkspace(),
      enterpriseEvents: [
        ev('a', { registrationDeadline: '2026-12-15' }),
        ev('c', { registrationDeadline: '2026-12-15', status: 'registered' }),
        ev('x', { status: 'cancelled' }),
      ],
    }
    const items = buildWorkspaceCalendarItems(ws)
    const keys = (list) => list.map((i) => i.key)
    expect(keys(buildAgenda(items, TODAY))).toEqual(['registration:a', 'enterprise:a', 'enterprise:c'])
    expect(keys(buildAgenda(items, TODAY, { includeCancelled: true }))).toContain('enterprise:x')
  })
})

describe('enterprise events and the calendar stay in sync', () => {
  const T = { now: new Date('2026-12-01T00:00:00.000Z') }

  it('shows one calendar item per event (no copy in calendarEvents), and follows edits and deletes', () => {
    let ws = createEmptyWorkspace()
    const created = createRecord(
      ws,
      'enterpriseEvents',
      { title: 'Fair', type: 'career_fair', startDate: '2026-12-20', registrationDeadline: '2026-12-15' },
      T,
    )
    expect(created.ok).toBe(true)
    ws = created.workspace
    const id = created.record.id
    expect(ws.calendarEvents).toEqual([])

    const onDay = (workspace, day) =>
      (placeItemsByDay(buildWorkspaceCalendarItems(workspace), day, day).get(day) ?? []).map((p) => p.item.key)
    expect(onDay(ws, '2026-12-20')).toEqual([`enterprise:${id}`])
    expect(onDay(ws, '2026-12-15')).toEqual([`registration:${id}`])

    ws = updateRecord(ws, 'enterpriseEvents', id, { startDate: '2026-12-22' }, T).workspace
    expect(onDay(ws, '2026-12-20')).toEqual([])
    expect(onDay(ws, '2026-12-22')).toEqual([`enterprise:${id}`])

    ws = updateRecord(ws, 'enterpriseEvents', id, { status: 'cancelled' }, T).workspace
    expect(onDay(ws, '2026-12-15')).toEqual([])

    ws = deleteRecord(ws, 'enterpriseEvents', id).workspace
    expect(buildWorkspaceCalendarItems(ws)).toEqual([])
  })

  it('rejects invalid input and survives export and import', () => {
    const ws = createEmptyWorkspace()
    const bad = createRecord(ws, 'enterpriseEvents', { title: '', startDate: '2026-12-20', endDate: '2026-12-19', sourceUrl: 'javascript:alert(1)' }, T)
    expect(bad.ok).toBe(false)
    expect(bad.errors.map((e) => e.field).sort()).toEqual(['endDate', 'sourceUrl', 'title', 'type'])

    const timed = createRecord(ws, 'enterpriseEvents', { title: 'Talk', type: 'workshop', startDate: '2026-12-20', allDay: false }, T)
    expect(timed.errors.map((e) => e.field)).toEqual(['startTime'])

    const good = createRecord(
      ws,
      'enterpriseEvents',
      { title: 'Talk', type: 'workshop', startDate: '2026-12-20', allDay: false, startTime: '14:00', sourceUrl: 'https://example.com', tags: ['a'] },
      T,
    )
    const imported = validateWorkspace(JSON.parse(JSON.stringify(good.workspace)))
    expect(imported.ok).toBe(true)
    expect(imported.workspace.enterpriseEvents).toEqual(good.workspace.enterpriseEvents)
  })
})
