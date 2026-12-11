import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import {
  getApplicationSnapshot,
  getDashboardMetrics,
  getOverdueOpportunities,
  getRecentExperiences,
  getRecentKnowledge,
  getInboxSummary,
  getRoadmapSummary,
  getUpcomingCoffeeChats,
  getUpcomingDeadlines,
  getUpcomingEvents,
  getUpcomingInterviewPreps,
  getWeekActions,
} from './dashboard.js'

const TODAY = '2026-12-08'
const ts = (day) => `2026-12-${String(day).padStart(2, '0')}T00:00:00.000Z`
const opp = (id, overrides) => ({
  id,
  company: `Co ${id}`,
  position: 'Intern',
  status: 'saved',
  deadline: null,
  createdAt: ts(1),
  updatedAt: ts(1),
  ...overrides,
})
const ev = (id, overrides) => ({
  id,
  title: `Event ${id}`,
  type: 'deadline',
  startDate: TODAY,
  endDate: null,
  allDay: true,
  startTime: null,
  endTime: null,
  relatedOpportunityId: null,
  status: 'upcoming',
  ...overrides,
})
const ws = (overrides) => ({ ...createEmptyWorkspace(), ...overrides })

describe('getDashboardMetrics (02 §B13)', () => {
  it('counts saved, active, upcoming deadlines, and knowledge items', () => {
    const workspace = ws({
      opportunities: [
        opp('a', { status: 'preparing', deadline: '2026-12-10' }),
        opp('b', { status: 'applied' }),
        opp('c', { status: 'interviewing' }),
        opp('d', { status: 'saved' }),
        opp('e', { status: 'offered', deadline: '2026-12-09' }),
      ],
      knowledgeItems: [{ id: 'k1' }, { id: 'k2' }],
      calendarEvents: [ev('x', { startDate: '2026-12-12' })],
    })
    expect(getDashboardMetrics(workspace, TODAY)).toEqual({
      savedOpportunities: 5,
      activeApplications: 3, // preparing + applied + interviewing
      upcomingDeadlines: 2, // a (derived) + x (manual); e is terminal
      knowledgeItems: 2,
    })
  })

  it('an empty workspace gives zeros', () => {
    expect(getDashboardMetrics(createEmptyWorkspace(), TODAY)).toEqual({
      savedOpportunities: 0,
      activeApplications: 0,
      upcomingDeadlines: 0,
      knowledgeItems: 0,
    })
  })
})

describe('getUpcomingDeadlines', () => {
  it('includes registration deadlines of saved enterprise events only (V0.2)', () => {
    const ee = (id, overrides) => ({ id, title: `Fair ${id}`, startDate: '2026-12-30', registrationDeadline: '2026-12-10', status: 'saved', ...overrides })
    const workspace = ws({
      enterpriseEvents: [
        ee('saved'),
        ee('registered', { status: 'registered' }),
        ee('cancelled', { status: 'cancelled' }),
        ee('late', { registrationDeadline: '2026-12-23' }),
        ee('none', { registrationDeadline: null }),
      ],
    })
    const items = getUpcomingDeadlines(workspace, TODAY)
    expect(items).toEqual([{ key: 'registration:saved', date: '2026-12-10', title: 'Fair saved', source: 'registration', eventId: 'saved' }])
    expect(getDashboardMetrics(workspace, TODAY).upcomingDeadlines).toBe(1)
  })

  it('window is [today, today + 14] inclusive', () => {
    const workspace = ws({
      opportunities: [
        opp('yesterday', { deadline: '2026-12-07' }),
        opp('today', { deadline: '2026-12-08' }),
        opp('day14', { deadline: '2026-12-22' }),
        opp('day15', { deadline: '2026-12-23' }),
      ],
      calendarEvents: [ev('m-today', { startDate: '2026-12-08' }), ev('m-day15', { startDate: '2026-12-23' })],
    })
    expect(getUpcomingDeadlines(workspace, TODAY).map((i) => i.key)).toEqual([
      'opportunity:today', // same date → by title: "Co today · Intern" < "Event m-today"
      'event:m-today',
      'opportunity:day14',
    ])
  })

  it('window crosses month and year boundaries', () => {
    const workspace = ws({ opportunities: [opp('jan', { deadline: '2027-01-05' }), opp('late', { deadline: '2027-01-06' })] })
    expect(getUpcomingDeadlines(workspace, '2026-12-22').map((i) => i.opportunityId)).toEqual(['jan'])
  })

  it('no duplicates: a linked manual deadline event replaces the derived item', () => {
    const workspace = ws({
      opportunities: [opp('a', { deadline: '2026-12-10', status: 'applied' })],
      calendarEvents: [ev('m', { startDate: '2026-12-10', relatedOpportunityId: 'a' })],
    })
    const items = getUpcomingDeadlines(workspace, TODAY)
    expect(items.map((i) => i.key)).toEqual(['event:m'])
    expect(items[0]).toMatchObject({ source: 'event', opportunityId: 'a' })
  })

  it('excludes terminal opportunities, non-deadline events, and completed/cancelled deadline events', () => {
    const workspace = ws({
      opportunities: [opp('r', { deadline: '2026-12-10', status: 'rejected' }), opp('w', { deadline: '2026-12-10', status: 'withdrawn' })],
      calendarEvents: [
        ev('interview', { type: 'interview', startDate: '2026-12-10' }),
        ev('done', { startDate: '2026-12-10', status: 'completed' }),
        ev('cancelled', { startDate: '2026-12-10', status: 'cancelled' }),
      ],
    })
    expect(getUpcomingDeadlines(workspace, TODAY)).toEqual([])
  })

  it('a cancelled linked deadline event does not hide the derived item', () => {
    const workspace = ws({
      opportunities: [opp('a', { deadline: '2026-12-10' })],
      calendarEvents: [ev('m', { startDate: '2026-12-10', relatedOpportunityId: 'a', status: 'cancelled' })],
    })
    expect(getUpcomingDeadlines(workspace, TODAY).map((i) => i.key)).toEqual(['opportunity:a'])
  })
})

describe('getOverdueOpportunities', () => {
  it('yesterday is overdue, today is not; terminal statuses excluded; most overdue first', () => {
    const list = [
      opp('yesterday', { deadline: '2026-12-07', status: 'applied' }),
      opp('today', { deadline: '2026-12-08', status: 'applied' }),
      opp('older', { deadline: '2026-11-20', status: 'interviewing' }),
      opp('saved', { deadline: '2026-12-01', status: 'saved' }),
      ...['offered', 'rejected', 'withdrawn', 'closed'].map((status) => opp(status, { deadline: '2026-12-01', status })),
      opp('none', { deadline: null, status: 'applied' }),
    ]
    expect(getOverdueOpportunities(list, TODAY).map((o) => o.id)).toEqual(['older', 'saved', 'yesterday'])
  })
})

describe('lists', () => {
  it('application snapshot: active only, most recently updated, max 5', () => {
    const list = [
      ...Array.from({ length: 6 }, (_, i) => opp(`a${i}`, { status: 'applied', updatedAt: ts(i + 1) })),
      opp('saved', { status: 'saved', updatedAt: ts(20) }),
    ]
    expect(getApplicationSnapshot(list).map((o) => o.id)).toEqual(['a5', 'a4', 'a3', 'a2', 'a1'])
  })

  it('recent knowledge: 3 newest by createdAt', () => {
    const items = [1, 5, 3, 4].map((day) => ({ id: `k${day}`, createdAt: ts(day), updatedAt: ts(30) }))
    expect(getRecentKnowledge(items).map((k) => k.id)).toEqual(['k5', 'k4', 'k3'])
  })

  it('recent experiences: internships and projects combined by updatedAt', () => {
    const internships = [{ id: 'i1', company: 'A', position: 'Intern', updatedAt: ts(3) }]
    const projects = [
      { id: 'p1', name: 'P1', updatedAt: ts(5) },
      { id: 'p2', name: 'P2', updatedAt: ts(1) },
      { id: 'p3', name: 'P3', updatedAt: ts(4) },
    ]
    expect(getRecentExperiences(internships, projects).map((x) => `${x.kind}:${x.record.id}`)).toEqual([
      'project:p1',
      'project:p3',
      'internship:i1',
    ])
    expect(getRecentExperiences(internships, [])[0].title).toBe('A · Intern')
  })
})

describe('getUpcomingEvents (V0.2 D17)', () => {
  const ee = (id, overrides) => ({
    id,
    title: `Fair ${id}`,
    startDate: '2026-12-10',
    endDate: null,
    allDay: true,
    startTime: null,
    endTime: null,
    registrationDeadline: null,
    status: 'saved',
    ...overrides,
  })

  it('lists events to attend in the next 14 days, apart from deadlines', () => {
    const workspace = ws({
      calendarEvents: [
        ev('interview', { type: 'interview', startDate: '2026-12-09', allDay: false, startTime: '10:00' }),
        ev('deadline', { type: 'deadline', startDate: '2026-12-09' }),
        ev('done', { type: 'interview', startDate: '2026-12-09', status: 'completed' }),
        ev('ongoing', { type: 'task', startDate: '2026-12-01', endDate: '2026-12-08' }),
        ev('past', { type: 'task', startDate: '2026-12-01', endDate: '2026-12-07' }),
        ev('late', { type: 'interview', startDate: '2026-12-23' }),
      ],
      enterpriseEvents: [
        ee('saved', { registrationDeadline: '2026-12-09' }),
        ee('registered', { status: 'registered', startDate: '2026-12-22' }),
        ee('cancelled', { status: 'cancelled' }),
      ],
    })
    expect(getUpcomingEvents(workspace, TODAY).map((i) => i.key)).toEqual([
      'event:ongoing',
      'event:interview',
      'enterprise:saved',
      'enterprise:registered',
    ])
  })

  it('shows at most 5', () => {
    const workspace = ws({ enterpriseEvents: Array.from({ length: 7 }, (_, i) => ee(`e${i}`)) })
    expect(getUpcomingEvents(workspace, TODAY)).toHaveLength(5)
  })
})

describe('getInboxSummary (V0.2 D17)', () => {
  it('counts open items and returns the 3 newest', () => {
    const item = (id, day, archivedAt = null) => ({ id, content: id, createdAt: ts(day), archivedAt })
    const summary = getInboxSummary([item('a', 1), item('b', 4), item('c', 2), item('d', 5, ts(6)), item('e', 3)])
    expect(summary.openCount).toBe(4)
    expect(summary.latest.map((i) => i.id)).toEqual(['b', 'e', 'c'])
  })
})

describe('getRoadmapSummary (V0.3 §4.2)', () => {
  const goal = (id, overrides) => ({ id, title: `Goal ${id}`, status: 'in_progress', targetDate: null, createdAt: ts(1), ...overrides })
  const milestone = (id, goalId, status) => ({ id, goalId, title: id, status, sortOrder: 0 })

  it('counts goals in progress and lists the first 3 by target date with progress', () => {
    const workspace = ws({
      roadmapGoals: [
        goal('late', { targetDate: '2027-06-01' }),
        goal('none'),
        goal('soon', { targetDate: '2027-01-01' }),
        goal('mid', { targetDate: '2027-03-01' }),
        goal('done', { status: 'completed', targetDate: '2026-12-01' }),
        goal('held', { status: 'on_hold' }),
      ],
      roadmapMilestones: [milestone('m1', 'soon', 'completed'), milestone('m2', 'soon', 'in_progress')],
    })
    const summary = getRoadmapSummary(workspace)
    expect(summary.activeCount).toBe(4)
    expect(summary.goals.map((g) => g.goal.id)).toEqual(['soon', 'mid', 'late'])
    expect(summary.goals[0].progress).toEqual({ total: 2, completed: 1, percent: 50 })
    expect(summary.goals[1].progress.percent).toBeNull()
  })

  it('is empty without goals in progress', () => {
    expect(getRoadmapSummary(ws({ roadmapGoals: [goal('a', { status: 'not_started' })] }))).toEqual({ activeCount: 0, goals: [] })
  })
})

describe('getUpcomingCoffeeChats (V0.3 §4.2)', () => {
  const chat = (id, overrides) => ({ id, meetingDate: TODAY, meetingTime: null, status: 'planned', createdAt: ts(1), ...overrides })

  it('lists planned chats from today through 14 days, soonest first, at most 5', () => {
    const chats = [
      chat('past', { meetingDate: '2026-12-07' }),
      chat('timed', { meetingTime: '10:00' }),
      chat('today'),
      chat('edge', { meetingDate: '2026-12-22' }),
      chat('beyond', { meetingDate: '2026-12-23' }),
      chat('cancelled', { status: 'cancelled' }),
      chat('completed', { status: 'completed' }),
      chat('d1', { meetingDate: '2026-12-09' }),
      chat('d2', { meetingDate: '2026-12-10' }),
      chat('d3', { meetingDate: '2026-12-11' }),
    ]
    expect(getUpcomingCoffeeChats(chats, TODAY).map((c) => c.id)).toEqual(['today', 'timed', 'd1', 'd2', 'd3'])
    expect(getUpcomingCoffeeChats(chats.slice(0, 5), TODAY).map((c) => c.id)).toEqual(['today', 'timed', 'edge'])
  })

  it('handles a workspace without chats', () => {
    expect(getUpcomingCoffeeChats(undefined, TODAY)).toEqual([])
  })
})

describe('getUpcomingInterviewPreps (V0.4 §6)', () => {
  const prep = (id, overrides) => ({ id, title: `Prep ${id}`, status: 'preparing', opportunityId: null, updatedAt: ts(1), ...overrides })
  it('lists unfinished preparations, dated by the next upcoming interview event of the opportunity', () => {
    const ws = {
      ...createEmptyWorkspace(),
      interviewPreparations: [
        prep('a', { opportunityId: 'o1', updatedAt: ts(2) }),
        prep('b', { opportunityId: 'o2', status: 'ready' }),
        prep('c', { updatedAt: ts(5) }),
        prep('d', { status: 'completed', opportunityId: 'o1' }),
        prep('e', { opportunityId: 'o3', updatedAt: ts(3) }),
      ],
      calendarEvents: [
        ev('1', { type: 'interview', relatedOpportunityId: 'o1', startDate: '2026-12-20' }),
        ev('2', { type: 'interview', relatedOpportunityId: 'o1', startDate: '2026-12-15' }),
        ev('3', { type: 'interview', relatedOpportunityId: 'o2', startDate: '2026-12-10' }),
        ev('4', { type: 'interview', relatedOpportunityId: 'o3', startDate: '2026-12-01' }), // past
        ev('5', { type: 'interview', relatedOpportunityId: 'o3', startDate: '2026-12-09', status: 'cancelled' }),
        ev('6', { type: 'deadline', relatedOpportunityId: 'o3', startDate: '2026-12-09' }),
      ],
    }
    const result = getUpcomingInterviewPreps(ws, TODAY)
    expect(result.total).toBe(4)
    expect(result.items.map((item) => [item.prep.id, item.interviewDate])).toEqual([
      ['b', '2026-12-10'],
      ['a', '2026-12-15'],
      ['c', null],
      ['e', null],
    ])
  })

  it('shows at most 5', () => {
    const ws = { ...createEmptyWorkspace(), interviewPreparations: Array.from({ length: 7 }, (_, i) => prep(`p${i}`)) }
    expect(getUpcomingInterviewPreps(ws, TODAY)).toMatchObject({ total: 7 })
    expect(getUpcomingInterviewPreps(ws, TODAY).items).toHaveLength(5)
  })
})

describe('getWeekActions (V0.4 §6)', () => {
  // TODAY 2026-12-08 is a Tuesday: the week is 2026-12-07 – 2026-12-13.
  const action = (id, overrides) => ({ id, title: `Action ${id}`, milestoneId: 'm1', status: 'not_started', dueDate: null, ...overrides })
  const ws = (actions) => ({
    ...createEmptyWorkspace(),
    roadmapGoals: [{ id: 'g1', title: 'Goal' }],
    roadmapMilestones: [{ id: 'm1', goalId: 'g1', title: 'M' }],
    roadmapActions: actions,
  })

  it('includes overdue, due this week (through Sunday), and blocked; excludes completed, on hold, and later', () => {
    const result = getWeekActions(
      ws([
        action('late', { dueDate: '2026-12-01', status: 'in_progress' }),
        action('mon', { dueDate: '2026-12-07' }),
        action('sun', { dueDate: '2026-12-13' }),
        action('next', { dueDate: '2026-12-14' }),
        action('blockedLater', { dueDate: '2026-12-30', status: 'blocked' }),
        action('blockedNoDate', { status: 'blocked' }),
        action('done', { dueDate: '2026-12-09', status: 'completed' }),
        action('held', { dueDate: '2026-12-09', status: 'on_hold' }),
        action('noDate'),
      ]),
      TODAY,
    )
    expect(result.items.map((item) => [item.action.id, item.group])).toEqual([
      ['late', 'overdue'],
      ['mon', 'overdue'],
      ['sun', 'week'],
      ['blockedLater', 'blocked'],
      ['blockedNoDate', 'blocked'],
    ])
    expect(result.total).toBe(5)
    expect(result.items[0].goal.title).toBe('Goal')
  })

  it('treats today as due this week, not overdue, and shows at most 5', () => {
    const result = getWeekActions(ws(Array.from({ length: 6 }, (_, i) => action(`t${i}`, { dueDate: TODAY }))), TODAY)
    expect(result.total).toBe(6)
    expect(result.items).toHaveLength(5)
    expect(result.items.every((item) => item.group === 'week')).toBe(true)
  })
})
