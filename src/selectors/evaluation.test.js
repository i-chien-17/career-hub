import { describe, expect, it } from 'vitest'
import { DEFAULT_EVALUATION_WEIGHTS as DEFAULTS, createEmptyWorkspace } from '../data/schema.js'
import { createRecord, updateEvaluationWeights, updateRecord } from '../data/workspaceOps.js'
import {
  compareByScore,
  computePriorityScore,
  countRated,
  describeDimensions,
  formatScore,
  getTopPriorities,
  weightsOf,
  weightsTotal,
} from './evaluation.js'
import { sortOpportunities } from './opportunities.js'

const ratings = (interest, skillMatch, careerValue, workingConditions, feasibility) => ({
  interestRating: interest,
  skillMatchRating: skillMatch,
  careerValueRating: careerValue,
  workingConditionsRating: workingConditions,
  applicationFeasibilityRating: feasibility,
})

let n = 0
const opp = (fields) => ({
  id: `o${++n}`,
  company: `Company ${n}`,
  position: 'Role',
  status: 'saved',
  deadline: null,
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...ratings(null, null, null, null, null),
  ...fields,
})

describe('computePriorityScore = Σ rating / 5 × weight (04 §3.1)', () => {
  it('ranges from 20 to 100 with the default weights', () => {
    expect(computePriorityScore(ratings(5, 5, 5, 5, 5), DEFAULTS)).toBe(100)
    expect(computePriorityScore(ratings(1, 1, 1, 1, 1), DEFAULTS)).toBe(20)
  })

  it('weights each dimension', () => {
    // 5/5×25 + 4/5×25 + 3/5×20 + 2/5×15 + 1/5×15 = 25 + 20 + 12 + 6 + 3
    expect(computePriorityScore(ratings(5, 4, 3, 2, 1), DEFAULTS)).toBe(66)
  })

  it('ignores 0% dimensions (D2) and keeps the 20–100 range', () => {
    const weights = { interest: 50, skillMatch: 50, careerValue: 0, workingConditions: 0, applicationFeasibility: 0 }
    expect(computePriorityScore(ratings(4, 2, 5, 5, 5), weights)).toBe(60)
    expect(computePriorityScore(ratings(4, 2, 1, 1, 1), weights)).toBe(60)
    expect(computePriorityScore(ratings(1, 1, 5, 5, 5), weights)).toBe(20)
  })

  it('is null until all five are rated (D12) — never 0', () => {
    expect(computePriorityScore(ratings(5, 5, 5, 5, null), DEFAULTS)).toBeNull()
    expect(computePriorityScore({}, DEFAULTS)).toBeNull()
  })

  it('keeps precision; formatScore shows at most one decimal', () => {
    const weights = { interest: 33, skillMatch: 33, careerValue: 34, workingConditions: 0, applicationFeasibility: 0 }
    const score = computePriorityScore(ratings(3, 4, 4, 1, 1), weights)
    expect(score).toBeCloseTo(73.4, 10) // 19.8 + 26.4 + 27.2
    expect(formatScore(score)).toBe('73.4')
    expect(formatScore(66)).toBe('66')
    expect(formatScore(73.24)).toBe('73.2')
    expect(formatScore(73.25)).toBe('73.3')
    expect(formatScore(null)).toBe('')
  })
})

describe('weights and dimensions', () => {
  it('weightsOf falls back to defaults; weightsTotal sums', () => {
    expect(weightsOf(createEmptyWorkspace())).toEqual(DEFAULTS)
    expect(weightsOf({})).toEqual(DEFAULTS)
    expect(weightsTotal(DEFAULTS)).toBe(100)
    expect(weightsTotal({ interest: 30, skillMatch: '', careerValue: 20 })).toBe(50)
  })

  it('describeDimensions marks 0% dimensions as not counted and computes points', () => {
    const weights = { ...DEFAULTS, workingConditions: 0, applicationFeasibility: 30 }
    const rows = describeDimensions(ratings(5, null, 3, 4, 2), weights)
    expect(rows.map((r) => [r.key, r.rating, r.counted, r.points])).toEqual([
      ['interest', 5, true, 25],
      ['skillMatch', null, true, null],
      ['careerValue', 3, true, 12],
      ['workingConditions', 4, false, 0],
      ['applicationFeasibility', 2, true, 12],
    ])
    expect(countRated(ratings(5, null, 3, 4, 2))).toBe(4)
  })
})

describe('changing weights updates every score; records are untouched', () => {
  it('recomputes from the new weights and back to defaults', () => {
    let ws = createEmptyWorkspace()
    const a = createRecord(ws, 'opportunities', { company: 'A', position: 'X', category: 'other', ...ratings(5, 1, 1, 1, 1) })
    ws = a.workspace
    const b = createRecord(ws, 'opportunities', { company: 'B', position: 'X', category: 'other', ...ratings(1, 5, 1, 1, 1) })
    ws = b.workspace

    const scores = (workspace) => workspace.opportunities.map((o) => computePriorityScore(o, weightsOf(workspace)))
    expect(scores(ws)).toEqual([40, 40])

    const tilted = updateEvaluationWeights(ws, { interest: 100, skillMatch: 0, careerValue: 0, workingConditions: 0, applicationFeasibility: 0 })
    expect(scores(tilted.workspace)).toEqual([100, 20])
    expect(tilted.workspace.opportunities).toBe(ws.opportunities)

    const restored = updateEvaluationWeights(tilted.workspace, { ...DEFAULTS })
    expect(scores(restored.workspace)).toEqual([40, 40])
  })

  it('the score never changes the status', () => {
    const created = createRecord(createEmptyWorkspace(), 'opportunities', { company: 'A', position: 'X', category: 'other', status: 'planned' })
    const rated = updateRecord(created.workspace, 'opportunities', created.record.id, ratings(5, 5, 5, 5, 5))
    expect(rated.record.status).toBe('planned')
  })
})

describe('sorting by score', () => {
  it('highest first, not evaluated last; ties by soonest deadline, then most recent update', () => {
    const high = opp({ ...ratings(5, 5, 5, 5, 5) })
    const tieLate = opp({ ...ratings(3, 3, 3, 3, 3), deadline: '2026-12-30' })
    const tieSoon = opp({ ...ratings(3, 3, 3, 3, 3), deadline: '2026-12-10' })
    const tieNone = opp({ ...ratings(3, 3, 3, 3, 3) })
    const partial = opp({ ...ratings(5, 5, 5, 5, null), updatedAt: '2026-12-05T00:00:00.000Z' })
    const none = opp({})
    const sorted = sortOpportunities([none, tieNone, partial, tieLate, high, tieSoon], 'score', DEFAULTS)
    expect(sorted.map((o) => o.id)).toEqual([high, tieSoon, tieLate, tieNone, partial, none].map((o) => o.id))
  })

  it('follows the weights', () => {
    const a = opp({ ...ratings(5, 1, 1, 1, 1) })
    const b = opp({ ...ratings(1, 5, 1, 1, 1) })
    const interestOnly = { interest: 100, skillMatch: 0, careerValue: 0, workingConditions: 0, applicationFeasibility: 0 }
    const skillOnly = { interest: 0, skillMatch: 100, careerValue: 0, workingConditions: 0, applicationFeasibility: 0 }
    expect(sortOpportunities([b, a], 'score', interestOnly)[0]).toBe(a)
    expect(sortOpportunities([a, b], 'score', skillOnly)[0]).toBe(b)
    expect(compareByScore(a, a, DEFAULTS)).toBe(0)
  })
})

describe('getTopPriorities (Dashboard, D3)', () => {
  it('lists evaluated open opportunities by score and counts the open ones not evaluated', () => {
    const top = opp({ ...ratings(5, 5, 5, 4, 4), status: 'applied' })
    const mid = opp({ ...ratings(3, 3, 3, 3, 3), status: 'interviewing' })
    const offered = opp({ ...ratings(5, 5, 5, 5, 5), status: 'offered' })
    const rejected = opp({ ...ratings(5, 5, 5, 5, 5), status: 'rejected' })
    const partial = opp({ ...ratings(5, null, null, null, null), status: 'planned' })
    const unrated = opp({ status: 'saved' })
    const closedUnrated = opp({ status: 'closed' })

    const result = getTopPriorities([mid, offered, partial, top, rejected, unrated, closedUnrated], DEFAULTS, 5)
    expect(result.items.map((i) => i.opportunity.id)).toEqual([top.id, mid.id])
    expect(result.items[0].score).toBe(94)
    expect(result.notEvaluated).toBe(2)
    expect(result.total).toBe(2)
  })

  it('respects the list size and reports the full total', () => {
    const many = Array.from({ length: 7 }, (_, i) => opp({ ...ratings(1 + (i % 5), 3, 3, 3, 3) }))
    const result = getTopPriorities(many, DEFAULTS, 5)
    expect(result.items).toHaveLength(5)
    expect(result.total).toBe(7)
    expect(result.items[0].score).toBeGreaterThanOrEqual(result.items[4].score)
  })

  it('is empty when nothing is evaluated', () => {
    expect(getTopPriorities([opp({})], DEFAULTS, 5)).toEqual({ items: [], notEvaluated: 1, total: 0 })
  })
})
