import { describe, expect, it } from 'vitest'
import {
  actionCounts,
  countGoalsByStatus,
  filterGoals,
  goalActionCount,
  goalMilestones,
  goalProgress,
  inboxItemLabel,
  linkableInboxItems,
  linkedInboxItems,
  milestoneActions,
  parseRoadmapQuery,
  sortGoals,
  toRoadmapSearchParams,
} from './roadmap.js'

const ts = (n) => `2026-01-0${n}T00:00:00.000Z`

const goal = (id, status, targetDate = null, createdAt = ts(1), extra = {}) => ({
  id,
  title: id,
  status,
  targetDate,
  createdAt,
  updatedAt: createdAt,
  linkedInboxItemIds: [],
  ...extra,
})
const milestone = (id, goalId, status, sortOrder, createdAt = ts(1)) => ({ id, goalId, title: id, status, sortOrder, createdAt })
const action = (id, milestoneId, status, sortOrder, createdAt = ts(1)) => ({ id, milestoneId, title: id, status, sortOrder, createdAt })

const workspace = () => ({
  roadmapGoals: [goal('g1', 'in_progress'), goal('g2', 'not_started')],
  roadmapMilestones: [
    milestone('m2', 'g1', 'not_started', 1),
    milestone('m1', 'g1', 'completed', 0),
    milestone('m3', 'g1', 'in_progress', 2),
    milestone('mx', 'g9', 'completed', 0),
  ],
  roadmapActions: [
    action('a2', 'm1', 'not_started', 1),
    action('a1', 'm1', 'completed', 0),
    action('a3', 'm3', 'completed', 0),
  ],
  inboxItems: [
    { id: 'i1', content: 'Open old', createdAt: ts(1), archivedAt: null },
    { id: 'i2', content: 'Open new', createdAt: ts(3), archivedAt: null },
    { id: 'i3', content: 'Archived', createdAt: ts(2), archivedAt: ts(4) },
  ],
})

describe('roadmap query', () => {
  it('accepts only known statuses and omits defaults from the URL', () => {
    expect(parseRoadmapQuery(new URLSearchParams('status=on_hold'))).toEqual({ status: 'on_hold' })
    expect(parseRoadmapQuery(new URLSearchParams('status=bogus'))).toEqual({ status: '' })
    expect(toRoadmapSearchParams({ status: '' }).toString()).toBe('')
    expect(toRoadmapSearchParams({ status: 'completed' }).toString()).toBe('status=completed')
  })

  it('filters goals by status', () => {
    const goals = workspace().roadmapGoals
    expect(filterGoals(goals, { status: '' })).toHaveLength(2)
    expect(filterGoals(goals, { status: 'not_started' }).map((g) => g.id)).toEqual(['g2'])
  })
})

describe('sortGoals', () => {
  it('orders by status, then target date (undated last), then newest', () => {
    const goals = [
      goal('done', 'completed', '2026-01-01'),
      goal('hold', 'on_hold'),
      goal('later', 'in_progress', '2026-09-01'),
      goal('undated-old', 'in_progress', null, ts(1)),
      goal('undated-new', 'in_progress', null, ts(2)),
      goal('soon', 'in_progress', '2026-03-01'),
      goal('todo', 'not_started'),
    ]
    expect(sortGoals(goals).map((g) => g.id)).toEqual(['soon', 'later', 'undated-new', 'undated-old', 'todo', 'hold', 'done'])
  })

  it('does not mutate its input', () => {
    const goals = [goal('a', 'completed'), goal('b', 'in_progress')]
    sortGoals(goals)
    expect(goals.map((g) => g.id)).toEqual(['a', 'b'])
  })
})

describe('progress', () => {
  it('counts completed milestones of the goal only', () => {
    expect(goalProgress(workspace(), 'g1')).toEqual({ total: 3, completed: 1, percent: 33 })
  })

  it('returns null percent when the goal has no milestones (not 0%)', () => {
    expect(goalProgress(workspace(), 'g2')).toEqual({ total: 0, completed: 0, percent: null })
  })

  it('ignores action status: all actions done does not complete the milestone', () => {
    const ws = workspace()
    ws.roadmapActions = ws.roadmapActions.map((a) => ({ ...a, status: 'completed' }))
    expect(goalProgress(ws, 'g1').completed).toBe(1)
  })

  it('reaches 100% when every milestone is completed', () => {
    const ws = workspace()
    ws.roadmapMilestones = ws.roadmapMilestones.map((m) => ({ ...m, status: 'completed' }))
    expect(goalProgress(ws, 'g1').percent).toBe(100)
  })

  it('counts actions per milestone and per goal', () => {
    expect(actionCounts(workspace(), 'm1')).toEqual({ total: 2, completed: 1 })
    expect(actionCounts(workspace(), 'm2')).toEqual({ total: 0, completed: 0 })
    expect(goalActionCount(workspace(), 'g1')).toBe(3)
    expect(goalActionCount(workspace(), 'g2')).toBe(0)
  })

  it('counts goals per status', () => {
    expect(countGoalsByStatus(workspace().roadmapGoals)).toEqual({ not_started: 1, in_progress: 1, completed: 0, on_hold: 0 })
  })
})

describe('children in display order', () => {
  it('lists milestones and actions by sortOrder under their parent', () => {
    expect(goalMilestones(workspace(), 'g1').map((m) => m.id)).toEqual(['m1', 'm2', 'm3'])
    expect(milestoneActions(workspace(), 'm1').map((a) => a.id)).toEqual(['a1', 'a2'])
    expect(milestoneActions(workspace(), 'm2')).toEqual([])
  })
})

describe('inbox links', () => {
  it('lists linked items in link order and skips missing ids', () => {
    const ws = workspace()
    const g = goal('g', 'in_progress', null, ts(1), { linkedInboxItemIds: ['i3', 'gone', 'i1'] })
    expect(linkedInboxItems(ws, g).map((i) => i.id)).toEqual(['i3', 'i1'])
  })

  it('offers unlinked items split into open and archived, newest first', () => {
    const ws = workspace()
    expect(linkableInboxItems(ws, goal('g', 'in_progress'))).toEqual({
      open: [ws.inboxItems[1], ws.inboxItems[0]],
      archived: [ws.inboxItems[2]],
    })
    const linked = goal('g', 'in_progress', null, ts(1), { linkedInboxItemIds: ['i2', 'i3'] })
    expect(linkableInboxItems(ws, linked)).toEqual({ open: [ws.inboxItems[0]], archived: [] })
  })

  it('shortens long inbox text to one line', () => {
    expect(inboxItemLabel({ content: 'a\n  b' })).toBe('a b')
    const label = inboxItemLabel({ content: 'x'.repeat(100) })
    expect(label).toHaveLength(80)
    expect(label.endsWith('…')).toBe(true)
  })
})
