/**
 * V0.4 F06 Roadmap: status per level (§4.6.2), backward planning (FR-RM-03),
 * action dates, completion time (§4.6.2a), and the weekly review helpers
 * (§4.6.5, FR-RM-09 – FR-RM-11).
 */
import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { createRecord, updateRecord } from '../data/workspaceOps.js'
import { backwardPlan, planWarningCount, startsAfterDue, statusOptionsFor } from './roadmap.js'
import { recordHref } from './recordLinks.js'
import { reviewForWeek, sortWeeklyReviews, weekActionSummary, weekRange, weekStartOf } from './weeklyReviews.js'

const T = new Date(2026, 11, 9, 10, 0) // local Wed 2026-12-09
let n = 0
const createId = () => `r-${++n}`

function add(ws, collection, input, now = T) {
  const result = createRecord(ws, collection, input, { now, createId })
  expect(result.errors ?? []).toEqual([])
  return [result.workspace, result.record]
}

function sample() {
  let ws = createEmptyWorkspace()
  let goal, m1, m2, a1, a2, a3, a4
  ;[ws, goal] = add(ws, 'roadmapGoals', { title: 'Internship', targetDate: '2027-03-01' })
  ;[ws, m1] = add(ws, 'roadmapMilestones', { goalId: goal.id, title: 'Skills', targetDate: '2027-01-15' })
  ;[ws, m2] = add(ws, 'roadmapMilestones', { goalId: goal.id, title: 'Apply', targetDate: '2027-03-10' })
  ;[ws, a1] = add(ws, 'roadmapActions', { milestoneId: m1.id, title: 'SQL', dueDate: '2027-01-10' })
  ;[ws, a2] = add(ws, 'roadmapActions', { milestoneId: m1.id, title: 'Python', dueDate: '2027-01-20' })
  ;[ws, a3] = add(ws, 'roadmapActions', { milestoneId: m1.id, title: 'Read' })
  ;[ws, a4] = add(ws, 'roadmapActions', { milestoneId: m2.id, title: 'Send CVs', dueDate: '2027-03-05' })
  return { ws, goal, m1, m2, a1, a2, a3, a4 }
}

describe('status per level (§4.6.2)', () => {
  it('offers Blocked for actions only', () => {
    expect(statusOptionsFor('roadmapActions').map((s) => s.value)).toEqual(['not_started', 'in_progress', 'completed', 'on_hold', 'blocked'])
    for (const collection of ['roadmapGoals', 'roadmapMilestones']) {
      expect(statusOptionsFor(collection).map((s) => s.value)).not.toContain('blocked')
    }
  })

  it('rejects Blocked on goals and milestones; accepts it on actions', () => {
    const { ws, goal, m1, a1 } = sample()
    expect(updateRecord(ws, 'roadmapGoals', goal.id, { status: 'blocked' }, { now: T }).ok).toBe(false)
    expect(updateRecord(ws, 'roadmapMilestones', m1.id, { status: 'blocked' }, { now: T }).ok).toBe(false)
    expect(updateRecord(ws, 'roadmapActions', a1.id, { status: 'blocked' }, { now: T }).ok).toBe(true)
  })
})

describe('backward planning (FR-RM-03)', () => {
  it('lists milestones and actions latest first, undated last', () => {
    const { ws, goal, m1, m2, a1, a2, a3, a4 } = sample()
    const plan = backwardPlan(ws, goal)
    expect(plan.map((entry) => entry.milestone.id)).toEqual([m2.id, m1.id])
    expect(plan[1].actions.map((entry) => entry.action.id)).toEqual([a2.id, a1.id, a3.id])
    expect(plan[0].actions.map((entry) => entry.action.id)).toEqual([a4.id])
  })

  it('flags a milestone after the goal and an action due after its milestone', () => {
    const { ws, goal } = sample()
    const plan = backwardPlan(ws, goal)
    expect(plan.map((entry) => entry.lateForGoal)).toEqual([true, false]) // Apply 03-10 > goal 03-01
    expect(plan[1].actions.map((entry) => entry.lateForMilestone)).toEqual([true, false, false]) // Python 01-20 > 01-15
    expect(planWarningCount(plan)).toBe(2)
  })

  it('does not flag anything when dates are missing', () => {
    const { ws, goal } = sample()
    const plan = backwardPlan(ws, { ...goal, targetDate: null })
    expect(plan.every((entry) => !entry.lateForGoal)).toBe(true)
  })
})

describe('action fields (§4.6.3)', () => {
  it('hints when the start date is after the due date', () => {
    expect(startsAfterDue({ startDate: '2027-01-05', dueDate: '2027-01-01' })).toBe(true)
    expect(startsAfterDue({ startDate: '2027-01-01', dueDate: '2027-01-01' })).toBe(false)
    expect(startsAfterDue({ startDate: '2027-01-05', dueDate: null })).toBe(false)
  })

  it('saves priority, hours, checklist, and links; rejects negative hours', () => {
    const { ws, a1 } = sample()
    const result = updateRecord(
      ws,
      'roadmapActions',
      a1.id,
      { priority: 'high', startDate: '2027-01-01', estimatedHours: '3', checklist: [{ id: 'c1', text: 'Watch lesson', done: false, sortOrder: 0 }] },
      { now: T },
    )
    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ priority: 'high', startDate: '2027-01-01', estimatedHours: 3 })
    expect(updateRecord(ws, 'roadmapActions', a1.id, { estimatedHours: -1 }, { now: T }).ok).toBe(false)
  })

  it('links related records to their pages', () => {
    expect(recordHref('opportunities', 'o1')).toBe('/opportunities/o1')
    expect(recordHref('knowledgeItems', 'k1')).toBe('/knowledge/k1')
    expect(recordHref('projects', 'p1')).toBe('/experience?tab=projects&project=p1')
    expect(recordHref('contacts', 'c1')).toBeNull()
  })
})

describe('weekly review helpers (§4.6.5)', () => {
  it('finds the Monday of any day', () => {
    expect(weekStartOf('2026-12-07')).toBe('2026-12-07') // Monday
    expect(weekStartOf('2026-12-09')).toBe('2026-12-07')
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07') // Sunday
    expect(weekStartOf('2027-01-01')).toBe('2026-12-28') // across the year
    expect(weekRange('2026-12-07')).toEqual({ start: '2026-12-07', end: '2026-12-13' })
  })

  it('lists actions completed during the week (by completedAt), due by its end, and blocked', () => {
    let { ws, a1, a2, a3, a4 } = sample()
    ws = updateRecord(ws, 'roadmapActions', a1.id, { status: 'completed', estimatedHours: 2 }, { now: new Date(2027, 0, 5, 9) }).workspace // Tue
    ws = updateRecord(ws, 'roadmapActions', a3.id, { status: 'completed', estimatedHours: 1 }, { now: new Date(2027, 0, 11, 9) }).workspace // next Mon
    ws = updateRecord(ws, 'roadmapActions', a4.id, { status: 'blocked', dueDate: '2027-01-02' }, { now: T }).workspace
    ws = updateRecord(ws, 'roadmapActions', a2.id, { dueDate: '2027-01-09' }, { now: T }).workspace
    const summary = weekActionSummary(ws, '2027-01-04')
    expect(summary.completed.map((entry) => entry.action.id)).toEqual([a1.id])
    expect(summary.completedHours).toBe(2)
    // Due by Sunday 01-10 and not completed, earliest first (the overdue blocked one too).
    expect(summary.due.map((entry) => entry.action.id)).toEqual([a4.id, a2.id])
    expect(summary.blocked.map((entry) => entry.action.id)).toEqual([a4.id])
    expect(summary.completed[0].milestone.title).toBe('Skills')
    expect(summary.completed[0].goal.title).toBe('Internship')
  })

  it('does not list completed actions without a completion time (V0.3 data)', () => {
    const { ws, a1 } = sample()
    const old = { ...ws, roadmapActions: ws.roadmapActions.map((a) => (a.id === a1.id ? { ...a, status: 'completed', completedAt: null } : a)) }
    expect(weekActionSummary(old, '2026-12-07').completed).toEqual([])
  })

  it('returns an empty summary for an invalid week', () => {
    expect(weekActionSummary(sample().ws, '')).toEqual({ completed: [], due: [], blocked: [], completedHours: 0 })
  })

  it('allows one review per Monday-start week', () => {
    let ws = createEmptyWorkspace()
    let first
    ;[ws, first] = add(ws, 'weeklyReviews', { weekStart: '2026-12-07', accomplishments: 'A' })
    ;[ws] = add(ws, 'weeklyReviews', { weekStart: '2026-11-30' })
    expect(createRecord(ws, 'weeklyReviews', { weekStart: '2026-12-07' }, { now: T, createId }).ok).toBe(false)
    expect(createRecord(ws, 'weeklyReviews', { weekStart: '2026-12-08' }, { now: T, createId }).ok).toBe(false) // not a Monday
    expect(reviewForWeek(ws, '2026-12-07')?.id).toBe(first.id)
    expect(reviewForWeek(ws, '2026-12-07', first.id)).toBeNull()
    expect(sortWeeklyReviews(ws.weeklyReviews).map((r) => r.weekStart)).toEqual(['2026-12-07', '2026-11-30'])
  })
})
