/**
 * Interview Preparation selectors (V0.4 F04: FR-IP-01, 02, 04–07, 09, 11)
 * and the ordered-item helpers shared with coffee chat follow-ups.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { createRecord, deleteRecord, updateRecord } from '../data/workspaceOps.js'
import { setActiveLocale } from '../i18n/index.js'
import {
  DEFAULT_PREP_QUERY,
  countPrepStatuses,
  defaultPrepTitle,
  filterPreps,
  hasActivePrepFilters,
  interviewReviewsForPrep,
  parsePrepQuery,
  prepDefaultsFromOpportunity,
  prepHref,
  prepProgress,
  prepQuestions,
  prepSnapshotChanges,
  prepSubtitle,
  prepsForOpportunity,
  sortPreps,
  toPrepSearchParams,
} from './interviewPrep.js'
import { appendItem, doneCount, moveItem, removeItem, sortedItems, updateItem } from './orderedItems.js'
import { recordName } from './taxonomy.js'

const T = new Date('2026-12-11T01:00:00.000Z')
let n = 0
const createId = () => `p-${++n}`

function add(ws, collection, input, now = T) {
  const result = createRecord(ws, collection, input, { now, createId })
  expect(result.errors ?? []).toEqual([])
  return [result.workspace, result.record]
}

function sample() {
  let ws = createEmptyWorkspace()
  let opp, other, prepA, prepB, prepC, r1, r2
  ;[ws, opp] = add(ws, 'opportunities', { company: 'Acme Bank', position: 'Analyst Intern', category: 'internship' })
  ;[ws, other] = add(ws, 'opportunities', { company: 'Globex', position: 'Engineer', category: 'full_time' })
  ;[ws, prepA] = add(ws, 'interviewPreparations', {
    title: 'Acme first round',
    opportunityId: opp.id,
    company: 'Acme Bank',
    position: 'Analyst Intern',
    companyResearch: 'Retail banking focus',
    questions: [
      { id: 'q1', question: 'Why banking?', answerDraft: 'Because…', sortOrder: 0 },
      { id: 'q2', question: 'Walk me through a DCF', answerDraft: '  ', sortOrder: 1 },
    ],
    checklist: [
      { id: 'c1', text: 'Print resume', done: true, sortOrder: 0 },
      { id: 'c2', text: 'Test camera', done: false, sortOrder: 1 },
    ],
  })
  ;[ws, prepB] = add(ws, 'interviewPreparations', { title: 'acme final', opportunityId: opp.id, status: 'ready' }, new Date('2026-12-12T00:00:00Z'))
  ;[ws, prepC] = add(ws, 'interviewPreparations', { title: 'Behavioral basics', status: 'completed', skillGaps: 'Storytelling' })
  ;[ws, r1] = add(ws, 'reviews', { type: 'interview', company: 'Acme Bank', date: '2026-11-01', opportunityId: opp.id, stage: 'HR' })
  ;[ws, r2] = add(ws, 'reviews', { type: 'interview', company: 'Acme Bank', date: '2026-12-01', opportunityId: opp.id, stage: 'Case' })
  ;[ws] = add(ws, 'reviews', { type: 'interview', company: 'Globex', date: '2026-12-02', opportunityId: other.id })
  ;[ws] = add(ws, 'reviews', { type: 'work', company: 'Acme Bank', date: '2026-12-03' })
  return { ws, opp, other, prepA, prepB, prepC, r1, r2 }
}

const ids = (records) => records.map((record) => record.id)

afterEach(() => setActiveLocale('en'))

describe('ordered items (shared by follow-ups, prep questions, and checklists)', () => {
  const items = [
    { id: 'b', text: 'B', done: false, sortOrder: 1 },
    { id: 'a', text: 'A', done: true, sortOrder: 0 },
  ]

  it('sorts by sortOrder without changing the input, and treats a missing list as empty', () => {
    expect(ids(sortedItems(items))).toEqual(['a', 'b'])
    expect(items[0].id).toBe('b')
    expect(sortedItems(undefined)).toEqual([])
  })

  it('appends, updates, removes, and moves with sortOrder renumbered 0…n-1', () => {
    const added = appendItem(items, { text: 'C', done: false }, () => 'c')
    expect(added.map((i) => [i.id, i.sortOrder])).toEqual([['a', 0], ['b', 1], ['c', 2]])
    expect(updateItem(added, 'b', { done: true }).find((i) => i.id === 'b').done).toBe(true)
    expect(removeItem(added, 'a').map((i) => [i.id, i.sortOrder])).toEqual([['b', 0], ['c', 1]])
    expect(moveItem(added, 'c', 'up').map((i) => i.id)).toEqual(['a', 'c', 'b'])
    expect(moveItem(added, 'a', 'up')).toBeNull()
    expect(moveItem(added, 'c', 'down')).toBeNull()
    expect(moveItem(added, 'missing', 'up')).toBeNull()
  })

  it('counts done items', () => {
    expect(doneCount(items)).toEqual({ done: 1, total: 2 })
    expect(doneCount(undefined)).toEqual({ done: 0, total: 0 })
  })
})

describe('opportunity snapshot (FR-IP-01)', () => {
  it('prefills from an opportunity with a suggested title', () => {
    const { opp } = sample()
    expect(prepDefaultsFromOpportunity(opp)).toEqual({
      opportunityId: opp.id,
      company: 'Acme Bank',
      position: 'Analyst Intern',
      title: 'Acme Bank · Analyst Intern interview',
    })
    setActiveLocale('zh-TW')
    expect(defaultPrepTitle(opp)).toBe('Acme Bank · Analyst Intern面試')
  })

  it('fills only empty fields and lists the ones that would be replaced', () => {
    const { opp } = sample()
    expect(prepSnapshotChanges({ company: '', position: '  ' }, opp)).toEqual({ fill: { company: 'Acme Bank', position: 'Analyst Intern' }, replace: {} })
    expect(prepSnapshotChanges({ company: 'Acme', position: ' Analyst Intern ' }, opp)).toEqual({ fill: {}, replace: { company: 'Acme Bank' } })
    expect(prepSnapshotChanges({ company: 'x', position: 'y' }, null)).toEqual({ fill: {}, replace: {} })
  })

  it('subtitle uses the snapshot, else the linked opportunity', () => {
    const { ws, prepA, prepB, prepC } = sample()
    expect(prepSubtitle(ws, prepA)).toBe('Acme Bank · Analyst Intern')
    expect(prepSubtitle(ws, prepB)).toBe('Acme Bank · Analyst Intern')
    expect(prepSubtitle(ws, prepC)).toBe('')
  })

  it('the snapshot stays when the opportunity changes', () => {
    const { ws, opp, prepA } = sample()
    const { workspace } = updateRecord(ws, 'opportunities', opp.id, { company: 'Acme Holdings' }, { now: T })
    expect(workspace.interviewPreparations.find((p) => p.id === prepA.id).company).toBe('Acme Bank')
  })
})

describe('progress and questions (FR-IP-04 – FR-IP-07)', () => {
  it('counts drafted answers (blank drafts do not count) and done checklist items', () => {
    const { prepA, prepC } = sample()
    expect(prepProgress(prepA)).toEqual({ answered: 1, questions: 2, done: 1, total: 2 })
    expect(prepProgress(prepC)).toEqual({ answered: 0, questions: 0, done: 0, total: 0 })
  })

  it('questions are shown in sortOrder and saved through the schema', () => {
    const { ws, prepA } = sample()
    const moved = moveItem(prepA.questions, 'q2', 'up')
    const result = updateRecord(ws, 'interviewPreparations', prepA.id, { questions: moved }, { now: T })
    expect(result.ok).toBe(true)
    expect(prepQuestions(result.record).map((q) => q.id)).toEqual(['q2', 'q1'])
  })

  it('rejects a question without text', () => {
    const { ws, prepA } = sample()
    const result = updateRecord(ws, 'interviewPreparations', prepA.id, { questions: appendItem(prepA.questions, { question: '', answerDraft: null }) }, { now: T })
    expect(result.ok).toBe(false)
  })
})

describe('related records (FR-IP-01, FR-IP-09, FR-IP-11)', () => {
  it('lists preparations of an opportunity, most recently updated first', () => {
    const { ws, opp, other, prepA, prepB } = sample()
    expect(ids(prepsForOpportunity(ws, opp.id))).toEqual([prepB.id, prepA.id])
    expect(prepsForOpportunity(ws, other.id)).toEqual([])
  })

  it('shows only interview reviews of the same opportunity, latest first', () => {
    const { ws, prepA, prepC, r1, r2 } = sample()
    expect(ids(interviewReviewsForPrep(ws, prepA))).toEqual([r2.id, r1.id])
    expect(interviewReviewsForPrep(ws, prepC)).toEqual([])
  })

  it('deleting the opportunity keeps the preparation and clears its link', () => {
    const { ws, opp, prepA } = sample()
    const result = deleteRecord(ws, 'opportunities', opp.id)
    expect(result.ok).toBe(true)
    const kept = result.workspace.interviewPreparations.find((p) => p.id === prepA.id)
    expect(kept.opportunityId).toBeNull()
    expect(kept.company).toBe('Acme Bank')
    expect(interviewReviewsForPrep(result.workspace, kept)).toEqual([])
  })

  it('names opportunities and coffee chats readably in pickers', () => {
    const { opp } = sample()
    expect(recordName(opp, 'opportunities')).toBe('Acme Bank · Analyst Intern')
  })
})

describe('list page (FR-IP-02)', () => {
  it('parses and serializes the query, ignoring unknown values', () => {
    const query = parsePrepQuery(new URLSearchParams('q=acme&status=ready&sort=title'))
    expect(query).toEqual({ q: 'acme', status: 'ready', sort: 'title' })
    expect(parsePrepQuery(new URLSearchParams('q=%20&status=blocked&sort=nope'))).toEqual(DEFAULT_PREP_QUERY)
    expect(toPrepSearchParams(query).toString()).toBe('q=acme&status=ready&sort=title')
    expect(toPrepSearchParams(DEFAULT_PREP_QUERY).toString()).toBe('')
    expect(hasActivePrepFilters(DEFAULT_PREP_QUERY)).toBe(false)
    expect(hasActivePrepFilters({ ...DEFAULT_PREP_QUERY, status: 'ready' })).toBe(true)
  })

  it('searches title, company, research, skill gaps, and questions; every term must match', () => {
    const { ws, prepA, prepB, prepC } = sample()
    const search = (q, status = '') => ids(filterPreps(ws, ws.interviewPreparations, { ...DEFAULT_PREP_QUERY, q, status }))
    expect(search('acme')).toEqual([prepA.id, prepB.id])
    expect(search('ACME first')).toEqual([prepA.id])
    expect(search('dcf')).toEqual([prepA.id])
    expect(search('retail')).toEqual([prepA.id])
    expect(search('storytelling')).toEqual([prepC.id])
    expect(search('analyst', 'ready')).toEqual([prepB.id]) // company/position from the linked opportunity
    expect(search('', 'completed')).toEqual([prepC.id])
  })

  it('sorts by updated, added, and title', () => {
    const { ws, prepA, prepB, prepC } = sample()
    const later = updateRecord(ws, 'interviewPreparations', prepC.id, { skillGaps: 'Storytelling and STAR' }, { now: new Date('2026-12-20T00:00:00Z') }).workspace
    expect(ids(sortPreps(later.interviewPreparations, 'updated'))[0]).toBe(prepC.id)
    expect(ids(sortPreps(ws.interviewPreparations, 'added'))[0]).toBe(prepB.id)
    expect(ids(sortPreps(ws.interviewPreparations, 'title'))).toEqual([prepB.id, prepA.id, prepC.id]) // case-insensitive: "acme final" < "Acme first round"
  })

  it('counts statuses and links to the detail page', () => {
    const { ws } = sample()
    expect(countPrepStatuses(ws.interviewPreparations)).toEqual({ preparing: 1, ready: 1, completed: 1 })
    expect(prepHref('x')).toBe('/interview-prep/x')
  })
})
