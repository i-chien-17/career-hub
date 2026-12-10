import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import {
  buildAgenda,
  buildMonthGrid,
  buildWorkspaceCalendarItems,
  compareItems,
  deriveCoffeeChatItems,
  deriveDeadlineItems,
  formatItemTime,
  formatMonthLabel,
  formatMonthParam,
  isHiddenOnGrid,
  itemStatus,
  parseMonth,
  placeItemsByDay,
  shiftMonth,
  toCalendarItems,
  weekdayOf,
} from './calendar.js'

const event = (id, overrides) => ({
  id,
  title: `Event ${id}`,
  type: 'other',
  startDate: '2026-12-10',
  endDate: null,
  allDay: true,
  startTime: null,
  endTime: null,
  relatedOpportunityId: null,
  status: 'upcoming',
  ...overrides,
})
const opp = (id, overrides) => ({ id, company: `Co ${id}`, position: 'Intern', status: 'applied', deadline: null, ...overrides })

describe('months', () => {
  it('parses and formats month params; rejects invalid values', () => {
    expect(parseMonth('2026-12')).toEqual({ year: 2026, month: 12 })
    expect(parseMonth('2026-13')).toBeNull()
    expect(parseMonth('2026-1')).toBeNull()
    expect(parseMonth(null)).toBeNull()
    expect(formatMonthParam({ year: 2027, month: 1 })).toBe('2027-01')
    expect(formatMonthLabel({ year: 2026, month: 12 })).toBe('December 2026')
  })

  it('shifts across year boundaries', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
    expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 })
    expect(shiftMonth({ year: 2026, month: 3 }, -15)).toEqual({ year: 2024, month: 12 })
  })

  it('weekdayOf uses calendar dates only', () => {
    expect(weekdayOf('2026-12-08')).toBe(2) // Tuesday
    expect(weekdayOf('2027-01-01')).toBe(5) // Friday
  })
})

describe('buildMonthGrid', () => {
  const flat = (weeks) => weeks.flat()

  it('December 2026: starts on Sun Nov 29, ends on Sat Jan 2 (year boundary), 5 weeks', () => {
    const weeks = buildMonthGrid({ year: 2026, month: 12 })
    expect(weeks).toHaveLength(5)
    expect(weeks.every((w) => w.length === 7)).toBe(true)
    expect(weeks[0][0]).toEqual({ date: '2026-11-29', inMonth: false })
    expect(weeks[0][2]).toEqual({ date: '2026-12-01', inMonth: true })
    expect(weeks.at(-1).at(-1)).toEqual({ date: '2027-01-02', inMonth: false })
    expect(flat(weeks).filter((d) => d.inMonth)).toHaveLength(31)
  })

  it('handles leap-year February and 6-week months', () => {
    const feb2028 = flat(buildMonthGrid({ year: 2028, month: 2 })).filter((d) => d.inMonth)
    expect(feb2028).toHaveLength(29)
    expect(feb2028.at(-1).date).toBe('2028-02-29')
    expect(flat(buildMonthGrid({ year: 2027, month: 2 })).filter((d) => d.inMonth)).toHaveLength(28)
    // May 2026 starts on Friday and has 31 days → 6 rows
    expect(buildMonthGrid({ year: 2026, month: 5 })).toHaveLength(6)
    // February 2026 starts on Sunday with 28 days → exactly 4 rows
    expect(buildMonthGrid({ year: 2026, month: 2 })).toHaveLength(4)
  })

  it('dates are consecutive with no gaps or repeats', () => {
    const days = flat(buildMonthGrid({ year: 2027, month: 1 })).map((d) => d.date)
    for (let i = 1; i < days.length; i += 1) {
      expect(new Date(`${days[i]}T00:00:00Z`) - new Date(`${days[i - 1]}T00:00:00Z`)).toBe(86_400_000)
    }
  })
})

describe('deriveDeadlineItems (02 §B13)', () => {
  const opportunities = [
    opp('a', { deadline: '2026-12-20' }),
    opp('b', { deadline: '2026-12-22', status: 'rejected' }),
    opp('c', { deadline: null }),
    opp('d', { deadline: '2026-12-25' }),
  ]

  it('one item per opportunity with a deadline; terminal statuses flagged', () => {
    const items = deriveDeadlineItems(opportunities, [])
    expect(items.map((i) => i.opportunityId)).toEqual(['a', 'b', 'd'])
    expect(items[0]).toEqual({ source: 'opportunity', opportunityId: 'a', date: '2026-12-20', title: 'Co a · Intern', status: 'applied', isTerminal: false })
    expect(items[1].isTerminal).toBe(true)
  })

  it('hidden when a non-cancelled manual deadline event links the same opportunity on the same date', () => {
    const events = [
      event('1', { type: 'deadline', relatedOpportunityId: 'a', startDate: '2026-12-20' }), // dedups a
      event('2', { type: 'deadline', relatedOpportunityId: 'd', startDate: '2026-12-24' }), // different date
      event('3', { type: 'interview', relatedOpportunityId: 'b', startDate: '2026-12-22' }), // not a deadline event
    ]
    expect(deriveDeadlineItems(opportunities, events).map((i) => i.opportunityId)).toEqual(['b', 'd'])
  })

  it('a cancelled manual deadline event does not hide the derived item', () => {
    const events = [event('1', { type: 'deadline', relatedOpportunityId: 'a', startDate: '2026-12-20', status: 'cancelled' })]
    expect(deriveDeadlineItems(opportunities, events).map((i) => i.opportunityId)).toContain('a')
  })

  it('a deadline therefore appears exactly once in the calendar items', () => {
    const events = [event('1', { type: 'deadline', relatedOpportunityId: 'a', startDate: '2026-12-20' })]
    const items = toCalendarItems(events, deriveDeadlineItems(opportunities, events))
    const onDay = placeItemsByDay(items, '2026-12-20', '2026-12-20').get('2026-12-20')
    expect(onDay.map((p) => p.item.key)).toEqual(['event:1'])
  })
})

describe('placeItemsByDay (multi-day spans)', () => {
  it('places a multi-day event on every day it spans, marking first and last day', () => {
    const items = toCalendarItems([event('m', { startDate: '2026-12-30', endDate: '2027-01-02' })], [])
    const byDay = placeItemsByDay(items, '2026-11-29', '2027-01-02')
    expect([...byDay.keys()]).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
    expect(byDay.get('2026-12-30')[0]).toMatchObject({ isStart: true, isEnd: false })
    expect(byDay.get('2026-12-31')[0]).toMatchObject({ isStart: false, isEnd: false })
    expect(byDay.get('2027-01-02')[0]).toMatchObject({ isStart: false, isEnd: true })
  })

  it('clips spans to the visible range and skips items outside it', () => {
    const items = toCalendarItems(
      [event('long', { startDate: '2026-11-20', endDate: '2026-12-01' }), event('out', { startDate: '2027-02-01' })],
      [],
    )
    const byDay = placeItemsByDay(items, '2026-11-29', '2027-01-02')
    expect([...byDay.keys()]).toEqual(['2026-11-29', '2026-11-30', '2026-12-01'])
    expect(byDay.get('2026-11-29')[0].isStart).toBe(false)
  })

  it('null or earlier endDate means a single day', () => {
    const items = toCalendarItems([event('x', { endDate: null }), event('y', { endDate: '2026-12-01' })], [])
    expect(items.map((i) => i.endDate)).toEqual(['2026-12-10', '2026-12-10'])
  })

  it('orders a day: all-day first, then by start time', () => {
    const items = toCalendarItems(
      [
        event('late', { allDay: false, startTime: '14:00' }),
        event('early', { allDay: false, startTime: '09:30' }),
        event('allday', { allDay: true }),
      ],
      [],
    )
    expect(placeItemsByDay(items, '2026-12-10', '2026-12-10').get('2026-12-10').map((p) => p.item.event.id)).toEqual(['allday', 'early', 'late'])
  })
})

describe('buildAgenda', () => {
  const today = '2026-12-08'
  const events = [
    event('past', { startDate: '2026-12-01' }),
    event('ongoing', { startDate: '2026-12-07', endDate: '2026-12-09' }),
    event('today-timed', { startDate: today, allDay: false, startTime: '10:00' }),
    event('today-allday', { startDate: today }),
    event('cancelled', { startDate: '2026-12-15', status: 'cancelled' }),
    event('done', { startDate: '2026-12-16', status: 'completed' }),
  ]
  const deadlines = [
    { source: 'opportunity', opportunityId: 'o1', date: '2026-12-12', title: 'Open', status: 'applied', isTerminal: false },
    { source: 'opportunity', opportunityId: 'o2', date: '2026-12-13', title: 'Closed', status: 'rejected', isTerminal: true },
    { source: 'opportunity', opportunityId: 'o3', date: '2026-12-05', title: 'Past', status: 'saved', isTerminal: false },
  ]
  const keys = (list) => list.map((i) => i.key)

  it('from today onward (including ongoing), sorted, excluding cancelled and terminal deadlines', () => {
    expect(keys(buildAgenda(toCalendarItems(events, deadlines), today))).toEqual([
      'event:ongoing',
      'event:today-allday',
      'event:today-timed',
      'deadline:o1',
      'event:done',
    ])
  })

  it('can include cancelled events', () => {
    expect(keys(buildAgenda(toCalendarItems(events, deadlines), today, { includeCancelled: true }))).toContain('event:cancelled')
  })
})

describe('formatItemTime / compareItems', () => {
  it('formats all-day and timed items', () => {
    expect(formatItemTime({ allDay: true })).toBe('All day')
    expect(formatItemTime({ allDay: false, startTime: '10:00', endTime: null })).toBe('10:00')
    expect(formatItemTime({ allDay: false, startTime: '10:00', endTime: '11:30' })).toBe('10:00–11:30')
  })

  it('compareItems breaks ties by title', () => {
    const a = { startDate: '2026-12-10', allDay: true, startTime: null, title: 'A' }
    const b = { ...a, title: 'B' }
    expect(compareItems(a, b)).toBeLessThan(0)
  })
})

describe('coffee chats on the calendar (V0.3 §3.4 E, P8)', () => {
  const chat = (id, overrides) => ({ id, contactName: 'Mei', company: 'Acme', meetingDate: '2026-12-12', meetingTime: null, status: 'planned', ...overrides })

  it('derives one read-only item per dated chat, timed when a meeting time is set', () => {
    const items = toCalendarItems([], [], [], [], deriveCoffeeChatItems([chat('a'), chat('b', { meetingTime: '09:30' }), chat('c', { meetingDate: '' })]))
    expect(items.map((i) => [i.key, i.kind, i.title, i.allDay, i.startTime])).toEqual([
      ['coffeeChat:a', 'coffeeChat', 'Mei · Acme', true, null],
      ['coffeeChat:b', 'coffeeChat', 'Mei · Acme', false, '09:30'],
    ])
    expect(itemStatus(items[0])).toBe('planned')
  })

  it('never copies chats into calendar events', () => {
    const workspace = { ...createEmptyWorkspace(), coffeeChats: [chat('a')] }
    const items = buildWorkspaceCalendarItems(workspace)
    expect(items.map((i) => i.kind)).toEqual(['coffeeChat'])
    expect(workspace.calendarEvents).toEqual([])
  })

  it('hides cancelled chats from the grid and from the agenda unless cancelled items are shown', () => {
    const items = toCalendarItems([], [], [], [], deriveCoffeeChatItems([chat('p'), chat('x', { status: 'cancelled' }), chat('d', { status: 'completed' })]))
    expect(items.filter((i) => !isHiddenOnGrid(i)).map((i) => i.key)).toEqual(['coffeeChat:p', 'coffeeChat:d'])
    expect(buildAgenda(items, '2026-12-10').map((i) => i.key)).toEqual(['coffeeChat:p', 'coffeeChat:d'])
    expect(buildAgenda(items, '2026-12-10', { includeCancelled: true }).map((i) => i.key)).toContain('coffeeChat:x')
    expect(buildAgenda(items, '2026-12-13')).toEqual([])
  })
})
