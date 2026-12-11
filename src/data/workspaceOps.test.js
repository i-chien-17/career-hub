import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from './schema.js'
import { countReferences, createRecord, createRecords, deleteRecord, stampWorkspace, updateRecord } from './workspaceOps.js'

const T0 = new Date('2026-12-01T08:00:00.000Z')
const T1 = new Date('2026-12-05T09:30:00.000Z')
const T2 = new Date('2026-12-08T10:00:00.000Z')

let counter = 0
const createId = () => `id-${++counter}`

function seeded() {
  let ws = createEmptyWorkspace()
  const add = (collection, input) => {
    const result = createRecord(ws, collection, input, { now: T0, createId })
    if (!result.ok) throw new Error(JSON.stringify(result.errors))
    ws = result.workspace
    return result.record
  }
  const resume = add('resumeVersions', { name: 'Resume v1' })
  const opp = add('opportunities', { company: 'A', position: 'Intern', category: 'internship', resumeVersionId: resume.id })
  const review = add('reviews', { type: 'interview', company: 'A', date: '2026-12-01', opportunityId: opp.id })
  const event = add('calendarEvents', { title: 'Interview', type: 'interview', startDate: '2026-12-10', relatedOpportunityId: opp.id })
  const other = add('calendarEvents', { title: 'Workshop', type: 'workshop', startDate: '2026-12-11' })
  return { ws: () => ws, resume, opp, review, event, other }
}

describe('createRecord', () => {
  it('adds a normalized record with id and equal createdAt/updatedAt', () => {
    const start = createEmptyWorkspace()
    const result = createRecord(start, 'opportunities', { company: ' A ', position: 'B', category: 'internship' }, { now: T0, createId })
    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ company: 'A', status: 'saved', createdAt: T0.toISOString(), updatedAt: T0.toISOString() })
    expect(result.workspace.opportunities).toHaveLength(1)
    expect(start.opportunities).toHaveLength(0) // input not mutated
  })

  it('ignores system fields supplied by the caller', () => {
    const result = createRecord(createEmptyWorkspace(), 'profileItems', { id: 'forged', createdAt: 'x', type: 'github', title: 'Code' }, { now: T0, createId })
    expect(result.record.id).not.toBe('forged')
    expect(result.record.createdAt).toBe(T0.toISOString())
  })

  it('regenerates an id that already exists', () => {
    const ids = ['same', 'same', 'fresh']
    const make = () => ids.shift()
    let ws = createRecord(createEmptyWorkspace(), 'profileItems', { type: 'github', title: 'A' }, { now: T0, createId: make }).workspace
    ws = createRecord(ws, 'profileItems', { type: 'github', title: 'B' }, { now: T0, createId: make }).workspace
    expect(ws.profileItems.map((r) => r.id)).toEqual(['same', 'fresh'])
  })

  it('returns field errors and does not change the workspace when invalid', () => {
    const start = createEmptyWorkspace()
    const result = createRecord(start, 'opportunities', { company: '', position: 'B', category: 'internship' }, { now: T0, createId })
    expect(result.ok).toBe(false)
    expect(result.errors[0].field).toBe('company')
  })

  it('rejects references to records that do not exist', () => {
    const result = createRecord(createEmptyWorkspace(), 'reviews', { type: 'interview', company: 'A', date: '2026-12-01', opportunityId: 'ghost' }, { now: T0, createId })
    expect(result.ok).toBe(false)
    expect(result.errors[0].field).toBe('opportunityId')
  })
})

describe('updateRecord', () => {
  it('applies changes and sets updatedAt to now, keeping id and createdAt', () => {
    const { ws, opp } = seeded()
    const result = updateRecord(ws(), 'opportunities', opp.id, { status: 'applied', appliedDate: '2026-12-05' }, { now: T1 })
    expect(result).toMatchObject({ ok: true, changed: true })
    expect(result.record).toMatchObject({ id: opp.id, createdAt: T0.toISOString(), updatedAt: T1.toISOString(), status: 'applied' })
  })

  it('keeps updatedAt when nothing actually changed', () => {
    const { ws, opp } = seeded()
    const result = updateRecord(ws(), 'opportunities', opp.id, { company: '  A  ' }, { now: T1 })
    expect(result.changed).toBe(false)
    expect(result.workspace).toBe(ws())
    expect(result.record.updatedAt).toBe(T0.toISOString())
  })

  it('reports a missing record', () => {
    const { ws } = seeded()
    expect(updateRecord(ws(), 'opportunities', 'gone', { company: 'X' })).toMatchObject({ ok: false, notFound: true })
  })

  it('clears interview-only fields when a review becomes a work review', () => {
    const { ws, review } = seeded()
    const result = updateRecord(ws(), 'reviews', review.id, { type: 'work' }, { now: T1 })
    expect(result.ok).toBe(true)
    expect(result.record.opportunityId).toBeNull()
  })

  it('returns validation errors without changing the workspace', () => {
    const { ws, opp } = seeded()
    const result = updateRecord(ws(), 'opportunities', opp.id, { jobUrl: 'javascript:alert(1)' }, { now: T1 })
    expect(result.ok).toBe(false)
    expect(result.errors[0].field).toBe('jobUrl')
  })
})

describe('countReferences / deleteRecord', () => {
  it('counts references grouped by collection and field', () => {
    const { ws, opp, resume } = seeded()
    expect(countReferences(ws(), 'opportunities', opp.id)).toEqual([
      { collection: 'reviews', field: 'opportunityId', count: 1 },
      { collection: 'calendarEvents', field: 'relatedOpportunityId', count: 1 },
    ])
    expect(countReferences(ws(), 'resumeVersions', resume.id)).toEqual([
      { collection: 'opportunities', field: 'resumeVersionId', count: 1 },
    ])
    expect(countReferences(ws(), 'knowledgeItems', 'x')).toEqual([])
  })

  it('deletes an opportunity, nulls its references, keeps the referencing records', () => {
    const { ws, opp, review, event, other } = seeded()
    const result = deleteRecord(ws(), 'opportunities', opp.id)
    expect(result.ok).toBe(true)
    expect(result.workspace.opportunities).toHaveLength(0)
    expect(result.workspace.reviews).toHaveLength(1)
    expect(result.workspace.calendarEvents).toHaveLength(2)
    expect(result.workspace.reviews[0].opportunityId).toBeNull()
    expect(result.workspace.calendarEvents.find((e) => e.id === event.id).relatedOpportunityId).toBeNull()
    // unrelated record untouched (same object)
    expect(result.workspace.calendarEvents.find((e) => e.id === other.id)).toBe(other)
    expect(review.opportunityId).toBe(opp.id) // original not mutated
  })

  it('does not change updatedAt of records whose references were cleared', () => {
    const { ws, opp, review, event } = seeded()
    const result = deleteRecord(ws(), 'opportunities', opp.id)
    expect(result.workspace.reviews[0].updatedAt).toBe(review.updatedAt)
    expect(result.workspace.calendarEvents.find((e) => e.id === event.id).updatedAt).toBe(event.updatedAt)
  })

  it('deleting a resume version clears resumeVersionId on opportunities only', () => {
    const { ws, resume, opp } = seeded()
    const result = deleteRecord(ws(), 'resumeVersions', resume.id)
    const updated = result.workspace.opportunities[0]
    expect(updated.resumeVersionId).toBeNull()
    expect(updated.updatedAt).toBe(opp.updatedAt)
    expect(result.cleared).toEqual([{ collection: 'opportunities', field: 'resumeVersionId', count: 1 }])
  })

  it('reports a missing record', () => {
    const { ws } = seeded()
    expect(deleteRecord(ws(), 'opportunities', 'gone')).toEqual({ ok: false, notFound: true })
  })
})

describe('stampWorkspace', () => {
  it('sets lastUpdatedAt without mutating the input', () => {
    const ws = createEmptyWorkspace()
    expect(stampWorkspace(ws, T2).lastUpdatedAt).toBe(T2.toISOString())
    expect(ws.lastUpdatedAt).toBeNull()
  })
})

describe('createRecords (V0.4 §4.6.7: one batch, all or nothing)', () => {
  function withGoal() {
    let ws = createEmptyWorkspace()
    const goal = createRecord(ws, 'roadmapGoals', { title: 'Goal', status: 'in_progress' }, { now: T0, createId })
    ws = goal.workspace
    const existing = createRecord(ws, 'roadmapMilestones', { goalId: goal.record.id, title: 'Existing' }, { now: T0, createId })
    return { ws: existing.workspace, goalId: goal.record.id, existing: existing.record }
  }

  it('creates parents and children in order, linking children by key', () => {
    const { ws, goalId, existing } = withGoal()
    const result = createRecords(
      ws,
      [
        { key: 'm0', collection: 'roadmapMilestones', input: { goalId, title: 'New 1' } },
        { collection: 'roadmapActions', parents: { milestoneId: 'm0' }, input: { title: 'A1' } },
        { collection: 'roadmapActions', parents: { milestoneId: 'm0' }, input: { title: 'A2' } },
        { key: 'm1', collection: 'roadmapMilestones', input: { goalId, title: 'New 2' } },
      ],
      { now: T1, createId },
    )
    expect(result.ok).toBe(true)
    const [m0, a1, a2, m1] = result.records
    expect(a1.milestoneId).toBe(m0.id)
    expect(a2.milestoneId).toBe(m0.id)
    expect(a2.sortOrder).toBeGreaterThan(a1.sortOrder)
    // new milestones go after the goal's existing ones
    expect(m0.sortOrder).toBeGreaterThan(existing.sortOrder)
    expect(m1.sortOrder).toBeGreaterThan(m0.sortOrder)
    expect(result.workspace.roadmapMilestones).toHaveLength(3)
    expect(result.workspace.roadmapMilestones[0]).toEqual(existing) // untouched
    expect(m0.createdAt).toBe(T1.toISOString())
    expect(ws.roadmapMilestones).toHaveLength(1) // input workspace not mutated
  })

  it('returns the failing index and leaves the workspace unchanged when any item is invalid', () => {
    const { ws, goalId } = withGoal()
    const result = createRecords(ws, [
      { key: 'm0', collection: 'roadmapMilestones', input: { goalId, title: 'Fine' } },
      { collection: 'roadmapActions', parents: { milestoneId: 'm0' }, input: { title: '' } },
    ], { createId })
    expect(result).toMatchObject({ ok: false, index: 1 })
    expect(result.errors[0].field).toBe('title')
    expect(result.workspace).toBeUndefined()
    expect(ws.roadmapMilestones).toHaveLength(1)
    expect(ws.roadmapActions).toHaveLength(0)
  })

  it('rejects a parent key that was not created earlier in the batch', () => {
    const { ws } = withGoal()
    const result = createRecords(ws, [{ collection: 'roadmapActions', parents: { milestoneId: 'missing' }, input: { title: 'A' } }], { createId })
    expect(result).toMatchObject({ ok: false, index: 0 })
    expect(result.errors[0].code).toBe('unknownParent')
  })

  it('an empty batch succeeds with nothing created', () => {
    const { ws } = withGoal()
    expect(createRecords(ws, [])).toEqual({ ok: true, workspace: ws, records: [] })
  })
})
