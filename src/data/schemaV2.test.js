/**
 * V0.2 data model (04_V0.2_Product_Spec, 05_V0.2_P0_Inventory §3):
 * evaluation fields and weights, knowledge–experience links, Enterprise
 * Events, Career Inbox, and the schema 1 → 2 migration. Since V0.3 the current
 * version is 3 (schemaV3.test.js): migrations from 1 continue to the current version.
 */
import { describe, expect, it } from 'vitest'
import { toV1Workspace } from '../test/v1Fixture.js'
import { buildDemoWorkspace } from './demoData.js'
import { isEvaluationComplete, nextEvaluatedAt } from './evaluation.js'
import { migrateWorkspace } from './migrations.js'
import { DEFAULT_EVALUATION_WEIGHTS, SCHEMA_VERSION, createDefaultSettings, createEmptyWorkspace } from './schema.js'
import { normalizeRecord, validateEvaluationWeights, validateRecord, validateSettings, validateWorkspace } from './validators.js'
import { countReferences, createRecord, deleteRecord, updateEvaluationWeights, updateRecord } from './workspaceOps.js'

const T1 = new Date('2026-12-09T01:00:00.000Z')
const T2 = new Date('2026-12-10T01:00:00.000Z')
const T3 = new Date('2026-12-11T01:00:00.000Z')

const BASE_OPP = { company: 'Company A', position: 'Data Intern', category: 'internship' }
const FULL = { interestRating: 5, skillMatchRating: 4, careerValueRating: 3, workingConditionsRating: 2, applicationFeasibilityRating: 1 }

let counter = 0
const createId = () => `id-${++counter}`
const errorFields = (collection, input, workspace) =>
  validateRecord(collection, normalizeRecord(collection, input), { workspace }).map((e) => e.field)

describe('schema 2 basics', () => {
  it('an empty workspace has default weights and the V0.2 collections', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(2)
    const workspace = createEmptyWorkspace()
    expect(workspace.settings.opportunityEvaluationWeights).toEqual(DEFAULT_EVALUATION_WEIGHTS)
    expect(workspace.enterpriseEvents).toEqual([])
    expect(workspace.inboxItems).toEqual([])
    expect(validateWorkspace(workspace).ok).toBe(true)
  })

  it('default weights are 25/25/20/15/15 and sum to 100', () => {
    expect(DEFAULT_EVALUATION_WEIGHTS).toEqual({ interest: 25, skillMatch: 25, careerValue: 20, workingConditions: 15, applicationFeasibility: 15 })
    expect(Object.values(DEFAULT_EVALUATION_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100)
  })
})

describe('opportunity ratings', () => {
  it('accept whole numbers 1–5 or empty', () => {
    expect(errorFields('opportunities', { ...BASE_OPP, ...FULL })).toEqual([])
    expect(errorFields('opportunities', { ...BASE_OPP, interestRating: '' })).toEqual([])
    expect(errorFields('opportunities', { ...BASE_OPP, interestRating: '4' })).toEqual([]) // form strings
  })

  it.each([0, 6, 3.5, -1, 'high', true])('reject %s', (value) => {
    expect(errorFields('opportunities', { ...BASE_OPP, skillMatchRating: value })).toEqual(['skillMatchRating'])
  })

  it('evaluation is complete only when all five are rated (D12)', () => {
    expect(isEvaluationComplete(FULL)).toBe(true)
    expect(isEvaluationComplete({ ...FULL, careerValueRating: null })).toBe(false)
    expect(isEvaluationComplete({})).toBe(false)
  })
})

describe('evaluatedAt is a system field', () => {
  const ws = () => createEmptyWorkspace()

  it('is set on create only when the evaluation is complete; user input is ignored', () => {
    const complete = createRecord(ws(), 'opportunities', { ...BASE_OPP, ...FULL, evaluatedAt: '2020-01-01T00:00:00.000Z' }, { now: T1, createId })
    expect(complete.record.evaluatedAt).toBe(T1.toISOString())
    const partial = createRecord(ws(), 'opportunities', { ...BASE_OPP, interestRating: 3, evaluatedAt: T1.toISOString() }, { now: T1, createId })
    expect(partial.record.evaluatedAt).toBeNull()
  })

  it('changes when a rating changes, not when other fields change, and clears when incomplete', () => {
    const created = createRecord(ws(), 'opportunities', { ...BASE_OPP, ...FULL }, { now: T1, createId })
    const id = created.record.id

    const notes = updateRecord(created.workspace, 'opportunities', id, { notes: 'Called recruiter', evaluationNotes: 'Why' }, { now: T2 })
    expect(notes.record.evaluatedAt).toBe(T1.toISOString())
    expect(notes.record.updatedAt).toBe(T2.toISOString())

    const rerated = updateRecord(notes.workspace, 'opportunities', id, { interestRating: 2 }, { now: T3 })
    expect(rerated.record.evaluatedAt).toBe(T3.toISOString())

    const cleared = updateRecord(rerated.workspace, 'opportunities', id, { interestRating: null }, { now: T3 })
    expect(cleared.record.evaluatedAt).toBeNull()
  })

  it('saving unchanged values (including a stale evaluatedAt) is not a change', () => {
    const created = createRecord(ws(), 'opportunities', { ...BASE_OPP, ...FULL }, { now: T1, createId })
    const result = updateRecord(created.workspace, 'opportunities', created.record.id, { ...created.record, evaluatedAt: null }, { now: T2 })
    expect(result.changed).toBe(false)
    expect(result.record.evaluatedAt).toBe(T1.toISOString())
  })

  it('nextEvaluatedAt sets a timestamp when an evaluation is completed later', () => {
    const before = { ...FULL, applicationFeasibilityRating: null, evaluatedAt: null }
    expect(nextEvaluatedAt(before, FULL, T2)).toBe(T2.toISOString())
  })
})

describe('evaluation weights (D2, D11)', () => {
  it('accept defaults and 0% dimensions; reject everything else', () => {
    expect(validateEvaluationWeights(DEFAULT_EVALUATION_WEIGHTS)).toEqual([])
    expect(validateEvaluationWeights({ interest: 50, skillMatch: 50, careerValue: 0, workingConditions: 0, applicationFeasibility: 0 })).toEqual([])
    expect(validateEvaluationWeights({ interest: 100, skillMatch: 0, careerValue: 0, workingConditions: 0, applicationFeasibility: 0 })).toEqual([])

    const fields = (weights) => validateEvaluationWeights(weights).map((e) => e.field)
    expect(fields({ ...DEFAULT_EVALUATION_WEIGHTS, interest: 30 })).toEqual(['total']) // 105
    expect(fields({ interest: 0, skillMatch: 0, careerValue: 0, workingConditions: 0, applicationFeasibility: 0 })).toEqual(['total'])
    expect(fields({ ...DEFAULT_EVALUATION_WEIGHTS, interest: -5, skillMatch: 55 })).toEqual(['interest'])
    expect(fields({ ...DEFAULT_EVALUATION_WEIGHTS, interest: 24.5, skillMatch: 25.5 })).toEqual(['interest', 'skillMatch'])
    expect(fields({ ...DEFAULT_EVALUATION_WEIGHTS, interest: '25' })).toEqual(['interest'])
    expect(fields({ interest: 25, skillMatch: 25, careerValue: 20, workingConditions: 30 })).toEqual(['applicationFeasibility'])
    expect(fields({ ...DEFAULT_EVALUATION_WEIGHTS, salary: 0 })).toEqual(['salary'])
    expect(fields(null)).toEqual(['total'])
  })

  it('validateSettings: missing → defaults; invalid → error', () => {
    expect(validateSettings(undefined)).toEqual({ settings: createDefaultSettings(), errors: [] })
    expect(validateSettings({})).toEqual({ settings: createDefaultSettings(), errors: [] })
    expect(validateSettings('x').errors).toHaveLength(1)
    const bad = validateSettings({ opportunityEvaluationWeights: { ...DEFAULT_EVALUATION_WEIGHTS, interest: 90 } })
    expect(bad.errors[0].field).toBe('opportunityEvaluationWeights.total')
  })

  it('invalid stored settings make the workspace invalid', () => {
    const workspace = { ...createEmptyWorkspace(), settings: { opportunityEvaluationWeights: { interest: 100 } } }
    const result = validateWorkspace(workspace)
    expect(result.ok).toBe(false)
    expect(result.errors.every((e) => e.path === 'settings')).toBe(true)
  })

  it('updateEvaluationWeights changes only settings; records keep updatedAt', () => {
    const created = createRecord(createEmptyWorkspace(), 'opportunities', { ...BASE_OPP, ...FULL }, { now: T1, createId })
    const weights = { interest: 40, skillMatch: 30, careerValue: 30, workingConditions: 0, applicationFeasibility: 0 }
    const result = updateEvaluationWeights(created.workspace, weights)
    expect(result).toMatchObject({ ok: true, changed: true })
    expect(result.workspace.settings.opportunityEvaluationWeights).toEqual(weights)
    expect(result.workspace.opportunities).toBe(created.workspace.opportunities)

    expect(updateEvaluationWeights(result.workspace, { ...weights })).toMatchObject({ ok: true, changed: false })
    expect(updateEvaluationWeights(result.workspace, { ...weights, interest: 41 })).toMatchObject({ ok: false })
  })
})

describe('knowledge–experience links (D7)', () => {
  function linked() {
    let ws = createEmptyWorkspace()
    const add = (collection, input, now = T1) => {
      const result = createRecord(ws, collection, input, { now, createId })
      ws = result.workspace
      return result.record
    }
    const internship = add('internships', { company: 'B', position: 'Intern' })
    const project = add('projects', { name: 'Dashboard' })
    const other = add('projects', { name: 'Other' })
    const knowledge = add('knowledgeItems', {
      title: 'SQL notes',
      category: 'skill_note',
      relatedInternshipIds: [internship.id],
      relatedProjectIds: [project.id, other.id],
    })
    return { ws, internship, project, other, knowledge }
  }

  it('normalizes ID lists: trims, drops empties and duplicates', () => {
    const record = normalizeRecord('knowledgeItems', { title: 'x', category: 'article', relatedProjectIds: [' a ', 'a', '', 'b'] })
    expect(record.relatedProjectIds).toEqual(['a', 'b'])
    expect(normalizeRecord('knowledgeItems', { title: 'x', category: 'article' }).relatedInternshipIds).toEqual([])
  })

  it('rejects malformed lists and links to records that do not exist', () => {
    expect(errorFields('knowledgeItems', { title: 'x', category: 'article', relatedProjectIds: 'abc' })).toEqual(['relatedProjectIds'])
    expect(errorFields('knowledgeItems', { title: 'x', category: 'article', relatedProjectIds: [3] })).toEqual(['relatedProjectIds'])
    const { ws, project } = linked()
    expect(errorFields('knowledgeItems', { title: 'x', category: 'article', relatedProjectIds: [project.id, 'missing'] }, ws)).toEqual([
      'relatedProjectIds',
    ])
  })

  it('deleting an experience removes only its ID; knowledge updatedAt is unchanged', () => {
    const { ws, project, other, knowledge } = linked()
    expect(countReferences(ws, 'projects', project.id)).toEqual([{ collection: 'knowledgeItems', field: 'relatedProjectIds', count: 1 }])
    const result = deleteRecord(ws, 'projects', project.id)
    const after = result.workspace.knowledgeItems[0]
    expect(after.relatedProjectIds).toEqual([other.id])
    expect(after.relatedInternshipIds).toEqual(knowledge.relatedInternshipIds)
    expect(after.updatedAt).toBe(knowledge.updatedAt)
    expect(result.cleared).toEqual([{ collection: 'knowledgeItems', field: 'relatedProjectIds', count: 1 }])
  })

  it('deleting knowledge never deletes experiences', () => {
    const { ws, knowledge } = linked()
    const result = deleteRecord(ws, 'knowledgeItems', knowledge.id)
    expect(result.workspace.internships).toHaveLength(1)
    expect(result.workspace.projects).toHaveLength(2)
  })

  it('import rejects dangling links and names the record and field', () => {
    const { ws, knowledge } = linked()
    const broken = { ...ws, knowledgeItems: [{ ...knowledge, relatedInternshipIds: ['ghost'] }] }
    const result = validateWorkspace(broken)
    expect(result.ok).toBe(false)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({ code: 'dangling_reference', field: 'relatedInternshipIds', id: knowledge.id })
  })
})

describe('Enterprise Events', () => {
  const event = { title: 'Company briefing', type: 'company_briefing', startDate: '2026-12-20' }

  it('requires title, type, and start date; status defaults to saved and allDay to true', () => {
    expect(errorFields('enterpriseEvents', {})).toEqual(['title', 'type', 'startDate'])
    const record = normalizeRecord('enterpriseEvents', event)
    expect(record).toMatchObject({ status: 'saved', allDay: true, registrationDeadline: null, tags: [] })
  })

  it('validates type, status, dates, times, and source URL', () => {
    expect(errorFields('enterpriseEvents', { ...event, type: 'party' })).toEqual(['type'])
    expect(errorFields('enterpriseEvents', { ...event, status: 'maybe' })).toEqual(['status'])
    expect(errorFields('enterpriseEvents', { ...event, endDate: '2026-12-19' })).toEqual(['endDate'])
    expect(errorFields('enterpriseEvents', { ...event, registrationDeadline: '2026-13-01' })).toEqual(['registrationDeadline'])
    expect(errorFields('enterpriseEvents', { ...event, allDay: false })).toEqual(['startTime'])
    expect(errorFields('enterpriseEvents', { ...event, allDay: false, startTime: '19:00', endTime: '18:00' })).toEqual(['endTime'])
    expect(errorFields('enterpriseEvents', { ...event, allDay: true, startTime: '19:00' })).toEqual(['startTime'])
    expect(errorFields('enterpriseEvents', { ...event, sourceUrl: 'javascript:alert(1)' })).toEqual(['sourceUrl'])
    expect(errorFields('enterpriseEvents', { ...event, sourceUrl: 'https://example.com/e' })).toEqual([])
  })

  it('saving an all-day event clears times', () => {
    const result = createRecord(createEmptyWorkspace(), 'enterpriseEvents', { ...event, allDay: true, startTime: '19:00' }, { now: T1, createId })
    expect(result.ok).toBe(true)
    expect(result.record.startTime).toBeNull()
  })
})

describe('Career Inbox', () => {
  it('requires content; type defaults to other; URL must be http(s)', () => {
    expect(errorFields('inboxItems', {})).toEqual(['content'])
    expect(normalizeRecord('inboxItems', { content: 'Idea' })).toMatchObject({ type: 'other', url: null, archivedAt: null })
    expect(errorFields('inboxItems', { content: 'x', type: 'todo' })).toEqual(['type'])
    expect(errorFields('inboxItems', { content: 'x', url: 'ftp://example.com' })).toEqual(['url'])
  })

  it('archiving and unarchiving are user changes', () => {
    const created = createRecord(createEmptyWorkspace(), 'inboxItems', { content: 'Read about analyst roles' }, { now: T1, createId })
    const archived = updateRecord(created.workspace, 'inboxItems', created.record.id, { archivedAt: T2.toISOString() }, { now: T2 })
    expect(archived.record).toMatchObject({ archivedAt: T2.toISOString(), updatedAt: T2.toISOString() })
    const restored = updateRecord(archived.workspace, 'inboxItems', created.record.id, { archivedAt: null }, { now: T3 })
    expect(restored.record.archivedAt).toBeNull()
    expect(errorFields('inboxItems', { content: 'x', archivedAt: 'yesterday' })).toEqual(['archivedAt'])
  })
})

describe('migration 1 → 2', () => {
  const v1 = () => toV1Workspace(buildDemoWorkspace({ now: T1, createId }))

  it('adds settings and the new collections without mutating the input', () => {
    const input = v1()
    const snapshot = JSON.stringify(input)
    const result = migrateWorkspace(input)
    expect(result).toMatchObject({ ok: true, fromVersion: 1 })
    expect(result.data.schemaVersion).toBe(SCHEMA_VERSION) // continues through later migrations
    expect(result.data.settings).toEqual(createDefaultSettings())
    expect(result.data.enterpriseEvents).toEqual([])
    expect(result.data.inboxItems).toEqual([])
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('keeps every V0.1 record and timestamp; new fields get defaults', () => {
    const input = v1()
    const validated = validateWorkspace(migrateWorkspace(input).data)
    expect(validated.ok).toBe(true)
    const ws = validated.workspace
    expect(ws.lastUpdatedAt).toBe(input.lastUpdatedAt)
    for (const collection of Object.keys(input).filter((key) => Array.isArray(input[key]))) {
      expect(ws[collection].map((r) => [r.id, r.createdAt, r.updatedAt])).toEqual(input[collection].map((r) => [r.id, r.createdAt, r.updatedAt]))
    }
    expect(ws.opportunities[0]).toMatchObject({ interestRating: null, evaluationNotes: null, evaluatedAt: null })
    expect(ws.knowledgeItems[0]).toMatchObject({ relatedInternshipIds: [], relatedProjectIds: [] })
  })

  it('is safe to repeat: current data passes through unchanged', () => {
    const once = migrateWorkspace(v1()).data
    const twice = migrateWorkspace(once)
    expect(twice).toMatchObject({ ok: true, fromVersion: SCHEMA_VERSION })
    expect(twice.data).toBe(once)
  })

  it('still rejects data from a newer version', () => {
    expect(migrateWorkspace({ ...createEmptyWorkspace(), schemaVersion: SCHEMA_VERSION + 1 })).toMatchObject({ ok: false, code: 'unsupported_version' })
  })
})
