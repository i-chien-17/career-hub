import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { serializeCalendar } from '../utils/ics.js'
import { buildExportEntries, countBySource, exportFileName, presetRange, validateRange } from './calendarExport.js'

const event = (id, overrides) => ({
  id,
  title: `Event ${id}`,
  type: 'interview',
  startDate: '2026-07-10',
  endDate: null,
  allDay: true,
  startTime: null,
  endTime: null,
  location: '',
  sourceUrl: null,
  relatedOpportunityId: null,
  description: '',
  status: 'upcoming',
  ...overrides,
})
const enterprise = (id, overrides) => ({
  id,
  title: `Fair ${id}`,
  organizer: 'Uni',
  type: 'career_fair',
  sourceUrl: null,
  location: '',
  startDate: '2026-07-15',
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
const opp = (id, overrides) => ({ id, company: `Co ${id}`, position: 'Intern', status: 'applied', deadline: null, jobUrl: null, ...overrides })
const ws = (overrides) => ({ ...createEmptyWorkspace(), ...overrides })
const JULY = { from: '2026-07-01', to: '2026-07-31' }
const uids = (entries) => entries.map((e) => e.uid.split('@')[0])

describe('ranges', () => {
  it('presets: this month and next 30 days (today + 29)', () => {
    expect(presetRange('this_month', '2026-02-14')).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(presetRange('this_month', '2028-02-03')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
    expect(presetRange('next_30_days', '2026-12-10')).toEqual({ from: '2026-12-10', to: '2027-01-08' })
  })

  it('rejects a start date after the end date and invalid dates', () => {
    expect(validateRange('2026-07-01', '2026-07-01')).toBeNull()
    expect(validateRange('2026-07-02', '2026-07-01')).toEqual({ field: 'to', message: 'End date cannot be earlier than start date.' })
    expect(validateRange('', '2026-07-01').field).toBe('from')
    expect(validateRange('2026-07-01', '2026-02-30').field).toBe('to')
    expect(exportFileName('2026-07-01', '2026-07-31')).toBe('career-hub-calendar-2026-07-01-to-2026-07-31.ics')
  })
})

describe('buildExportEntries', () => {
  it('includes multi-day items that overlap the range', () => {
    const workspace = ws({
      calendarEvents: [
        event('overlap', { startDate: '2026-06-28', endDate: '2026-07-02' }),
        event('before', { startDate: '2026-06-20', endDate: '2026-06-30' }),
        event('after', { startDate: '2026-08-01' }),
        event('lastday', { startDate: '2026-07-31' }),
      ],
    })
    expect(uids(buildExportEntries(workspace, JULY))).toEqual(['event-overlap', 'event-lastday'])
  })

  it('exports every source once, deduplicating manual deadline events', () => {
    const workspace = ws({
      opportunities: [opp('a', { deadline: '2026-07-20' }), opp('b', { deadline: '2026-07-21', jobUrl: 'https://jobs.example.com/b' })],
      calendarEvents: [event('manual', { type: 'deadline', startDate: '2026-07-20', relatedOpportunityId: 'a' })],
      enterpriseEvents: [enterprise('f', { registrationDeadline: '2026-07-05' })],
    })
    const entries = buildExportEntries(workspace, JULY)
    expect(uids(entries)).toEqual(['registration-f', 'enterprise-f', 'event-manual', 'deadline-b'])
    expect(countBySource(entries)).toEqual({ events: 1, enterprise: 1, deadlines: 1, registrations: 1, coffeeChats: 0, total: 4 })
    const deadline = entries.find((e) => e.source === 'deadlines')
    expect(deadline).toMatchObject({ summary: 'Deadline: Co b · Intern', url: 'https://jobs.example.com/b', allDay: true, transparent: true })
    expect(deadline.categories).toEqual(['Career Hub', 'Opportunity deadline'])
    expect(entries.find((e) => e.source === 'registrations').summary).toBe('Registration deadline: Fair f')
  })

  it('excludes cancelled events unless included, and marks them cancelled (D5)', () => {
    const workspace = ws({
      calendarEvents: [event('c', { status: 'cancelled' })],
      enterpriseEvents: [enterprise('x', { status: 'cancelled', registrationDeadline: '2026-07-05' })],
    })
    expect(buildExportEntries(workspace, JULY)).toEqual([])
    const entries = buildExportEntries(workspace, { ...JULY, includeCancelled: true })
    expect(uids(entries)).toEqual(['event-c', 'enterprise-x']) // no registration item for a cancelled event (D9)
    expect(entries.every((e) => e.cancelled && e.summary.startsWith('[Cancelled] '))).toBe(true)
  })

  it('excludes deadlines of closed opportunities unless included (D8)', () => {
    const workspace = ws({ opportunities: [opp('r', { status: 'rejected', deadline: '2026-07-20' })] })
    expect(buildExportEntries(workspace, JULY)).toEqual([])
    expect(buildExportEntries(workspace, { ...JULY, includeClosed: true })[0].summary).toBe('[Closed] Deadline: Co r · Intern')
    expect(buildExportEntries(workspace, { ...JULY, includeCancelled: true })).toEqual([])
  })

  it('keeps entered times in the file (no UTC conversion)', () => {
    const workspace = ws({
      enterpriseEvents: [enterprise('t', { allDay: false, startTime: '23:30', endTime: '23:59', startDate: '2026-07-31' })],
    })
    const text = serializeCalendar(buildExportEntries(workspace, JULY), { now: new Date('2026-07-01T00:00:00Z') })
    expect(text).toContain('DTSTART:20260731T233000\r\n')
    expect(text).toContain('DTEND:20260731T235900\r\n')
    expect(text).toContain('UID:enterprise-t@career-hub.local\r\n')
  })
})

describe('coffee chats in the .ics export (V0.3 §3.4 E, P8)', () => {
  const chat = (id, overrides) => ({
    id,
    contactName: 'Mei Lin',
    company: 'Harborview',
    jobTitle: 'Analyst',
    meetingDate: '2026-07-12',
    meetingTime: null,
    meetingType: 'online',
    selectedQuestions: [{ id: 'q1', builtinKey: null, text: 'Secret question?', answer: 'Secret answer', sortOrder: 0 }],
    reflection: 'Private reflection',
    followUpActions: 'Private follow-up',
    status: 'planned',
    ...overrides,
  })

  it('exports dated chats with who, when, and how — never questions, answers, or notes', () => {
    const entries = buildExportEntries(ws({ coffeeChats: [chat('c', { meetingTime: '14:30' })] }), JULY)
    expect(uids(entries)).toEqual(['coffee-chat-c'])
    expect(entries[0]).toMatchObject({
      source: 'coffeeChats',
      summary: 'Coffee chat: Mei Lin · Harborview',
      allDay: false,
      startTime: '14:30',
      categories: ['Career Hub', 'Coffee chat'],
    })
    expect(entries[0].description).toBe('Job title: Analyst\nMeeting type: Online\nStatus: Planned')
    const text = serializeCalendar(entries)
    expect(text).toContain('DTSTART:20260712T143000\r\n')
    for (const secret of ['Secret question', 'Secret answer', 'Private reflection', 'Private follow-up']) expect(text).not.toContain(secret)
    expect(countBySource(entries)).toMatchObject({ coffeeChats: 1, total: 1 })
  })

  it('exports an untimed chat as an all-day entry', () => {
    const [entry] = buildExportEntries(ws({ coffeeChats: [chat('c')] }), JULY)
    expect(entry).toMatchObject({ allDay: true, startDate: '2026-07-12', endDate: '2026-07-12' })
  })

  it('leaves cancelled chats out unless cancelled items are included, then marks them', () => {
    const workspace = ws({ coffeeChats: [chat('x', { status: 'cancelled' }), chat('done', { status: 'completed' })] })
    expect(uids(buildExportEntries(workspace, JULY))).toEqual(['coffee-chat-done'])
    const entries = buildExportEntries(workspace, { ...JULY, includeCancelled: true })
    const cancelled = entries.find((e) => e.uid.startsWith('coffee-chat-x'))
    expect(cancelled).toMatchObject({ cancelled: true, summary: '[Cancelled] Coffee chat: Mei Lin · Harborview' })
  })

  it('respects the date range', () => {
    expect(buildExportEntries(ws({ coffeeChats: [chat('c', { meetingDate: '2026-08-01' })] }), JULY)).toEqual([])
  })
})
