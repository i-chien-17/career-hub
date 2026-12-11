/**
 * V0.4 data model (11_V0.4_Product_Spec §4, §8; 12_V0.4_P0_Inventory D1–D10):
 * schema 4, the v3 → v4 migration, the 7 new collections, new fields on
 * existing collections, the 23 new references (all onDelete 'clear'),
 * Action-only `blocked`, `completedAt`, checklists, and one Weekly Review per week.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { setActiveLocale } from '../i18n/index.js'
import { toV1Workspace, toV2Workspace, toV3Workspace, V4_COLLECTIONS, V4_FIELDS, v4FieldsNotDefault, withoutV4Fields } from '../test/v1Fixture.js'
import { parseBackup, serializeWorkspace } from './backup.js'
import { buildDemoWorkspace } from './demoData.js'
import { migrateWorkspace } from './migrations.js'
import { COLLECTIONS, FIELD_DEFINITIONS, REFERENCES, SCHEMA_VERSION, createEmptyWorkspace } from './schema.js'
import { normalizeRecord, validateRecord, validateWorkspace } from './validators.js'
import { countReferences, createRecord, deleteRecord, moveRecord, updateRecord } from './workspaceOps.js'

const T1 = new Date('2026-12-09T01:00:00.000Z')
const T2 = new Date('2026-12-10T01:00:00.000Z')
const T3 = new Date('2026-12-11T01:00:00.000Z')

let n = 0
const createId = () => `id-${++n}`
const demo = () => buildDemoWorkspace({ now: T1, today: '2026-12-09', createId, locale: 'en' })

afterEach(() => setActiveLocale('en'))

/** Smallest valid input per collection (parents are filled in by `seed`). */
const MINIMAL = {
  opportunities: { company: 'Example Co.', position: 'Analyst', category: 'internship' },
  knowledgeItems: { title: 'Notes', category: 'article' },
  internships: { company: 'Example Co.', position: 'Intern' },
  projects: { name: 'Project' },
  coffeeChats: { meetingDate: '2026-12-20' },
  industries: { name: 'Fintech' },
  companies: { name: 'Example Bank' },
  roles: { name: 'Data Analyst' },
  resources: { name: 'Job board', url: 'https://example.com/jobs', category: 'job_platform' },
  contacts: { name: 'Alex Example' },
  interviewPreparations: { title: 'First round' },
  weeklyReviews: { weekStart: '2026-12-07' },
}

function make(ws, collection, input, now = T1) {
  const result = createRecord(ws, collection, input, { now, createId })
  expect(result.errors ?? [], `${collection} ${JSON.stringify(input)}`).toEqual([])
  return { ws: result.workspace, record: result.record }
}

/** Goal → Milestone → Action chain; returns { ws, action }. */
function withAction(ws, input = {}, now = T1) {
  const goal = make(ws, 'roadmapGoals', { title: 'Goal' }, now)
  const milestone = make(goal.ws, 'roadmapMilestones', { goalId: goal.record.id, title: 'Milestone' }, now)
  const action = make(milestone.ws, 'roadmapActions', { milestoneId: milestone.record.id, title: 'Action', ...input }, now)
  return { ws: action.ws, action: action.record, milestone: milestone.record }
}

const errorCodes = (collection, input, workspace) =>
  validateRecord(collection, normalizeRecord(collection, input), { workspace }).map((e) => `${e.field}:${e.code}`)

const NEW_REFERENCES = REFERENCES.filter(
  (r) => V4_COLLECTIONS.includes(r.from) || V4_COLLECTIONS.includes(r.to) || (V4_FIELDS[r.from] ?? []).includes(r.field),
)

/* ------------------------------------------------------------------ */

describe('schema 4 basics (§8.2, §8.3)', () => {
  it('is version 4 with the 7 new collections; an empty workspace validates', () => {
    expect(SCHEMA_VERSION).toBe(4)
    expect(COLLECTIONS).toHaveLength(22)
    const ws = createEmptyWorkspace()
    for (const collection of V4_COLLECTIONS) {
      expect(COLLECTIONS).toContain(collection)
      expect(ws[collection]).toEqual([])
    }
    expect(validateWorkspace(ws).ok).toBe(true)
  })

  it('adds the listed fields to existing collections', () => {
    for (const [collection, fields] of Object.entries(V4_FIELDS)) {
      for (const field of fields) expect(FIELD_DEFINITIONS[collection], `${collection}.${field}`).toHaveProperty(field)
    }
  })

  it('has exactly 23 new references, all onDelete clear, every one on a top-level field (D7, D8)', () => {
    expect(NEW_REFERENCES).toHaveLength(23)
    for (const reference of NEW_REFERENCES) {
      expect(reference.onDelete ?? 'clear', `${reference.from}.${reference.field}`).toBe('clear')
      const definition = FIELD_DEFINITIONS[reference.from][reference.field]
      expect(definition.kind).toBe(reference.many ? 'refList' : 'ref')
      expect(definition.collection).toBe(reference.to)
    }
    expect(REFERENCES.filter((r) => r.onDelete === 'cascade').map((r) => r.from)).toEqual(['roadmapMilestones', 'roadmapActions'])
  })
})

/* ------------------------------------------------------------------ */

describe('migration 3 → 4 (§8.4)', () => {
  const v3 = () => toV3Workspace(demo())

  it('adds the 7 collections without touching records, settings, or lastUpdatedAt; input not mutated', () => {
    const input = v3()
    const snapshot = JSON.stringify(input)
    const result = migrateWorkspace(input)
    expect(result).toMatchObject({ ok: true, fromVersion: 3 })
    expect(result.data.schemaVersion).toBe(4)
    for (const collection of V4_COLLECTIONS) expect(result.data[collection]).toEqual([])
    expect(result.data.settings).toEqual(input.settings)
    expect(result.data.lastUpdatedAt).toBe(input.lastUpdatedAt)
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('keeps every V0.3 value, id, and updatedAt; new fields get defaults; nothing is created (FR-DM-04, FR-DM-11)', () => {
    const input = v3()
    const validated = validateWorkspace(migrateWorkspace(input).data)
    expect(validated.errors).toEqual([])
    for (const collection of Object.keys(input).filter((key) => Array.isArray(input[key]))) {
      // Exactly the stored records, plus the V0.4 fields at their defaults (nothing else added).
      expect(withoutV4Fields(collection, validated.workspace[collection]), collection).toEqual(input[collection])
      expect(v4FieldsNotDefault(collection, validated.workspace[collection]), collection).toEqual([])
    }
    for (const collection of V4_COLLECTIONS) expect(validated.workspace[collection]).toEqual([])
    // V0.3 completed Actions are not back-filled (§4.6.2a).
    expect(validated.workspace.roadmapActions.some((a) => a.status === 'completed')).toBe(true)
    expect(validated.workspace.roadmapActions.every((a) => a.completedAt === null)).toBe(true)
  })

  it('V0.1 and V0.2 data migrate to 4 in one go', () => {
    for (const [from, data] of [
      [1, toV1Workspace(demo())],
      [2, toV2Workspace(demo())],
    ]) {
      const result = migrateWorkspace(data)
      expect(result).toMatchObject({ ok: true, fromVersion: from })
      expect(result.data.schemaVersion).toBe(4)
      expect(validateWorkspace(result.data).errors).toEqual([])
    }
  })

  it('is safe to repeat; data from a newer version is refused', () => {
    const once = migrateWorkspace(v3()).data
    expect(migrateWorkspace(once).data).toBe(once)
    expect(migrateWorkspace({ ...once, schemaVersion: 5 })).toMatchObject({ ok: false, code: 'unsupported_version' })
  })
})

/* ------------------------------------------------------------------ */

describe('new collections (§4.1–§4.6)', () => {
  it('minimal records validate; required fields are enforced', () => {
    let ws = createEmptyWorkspace()
    for (const collection of V4_COLLECTIONS) ws = make(ws, collection, MINIMAL[collection]).ws
    expect(validateWorkspace(ws).ok).toBe(true)
    expect(errorCodes('industries', {})).toEqual(['name:required'])
    expect(errorCodes('companies', { name: 'X', website: 'example.com' })).toEqual(['website:invalidUrl'])
    expect(errorCodes('resources', { name: 'X' })).toEqual(['url:required', 'category:required'])
    expect(errorCodes('resources', { name: 'X', url: 'javascript:alert(1)', category: 'nope' })).toEqual([
      'url:invalidUrl',
      'category:unsupportedValue',
    ])
    expect(errorCodes('contacts', { name: 'A', linkedinUrl: 'not a url' })).toEqual(['linkedinUrl:invalidUrl'])
    expect(errorCodes('interviewPreparations', {})).toEqual(['title:required'])
    expect(errorCodes('weeklyReviews', {})).toEqual(['weekStart:required'])
  })

  it('Interview Preparation: status defaults to preparing; questions and checklist are validated', () => {
    const { record } = make(createEmptyWorkspace(), 'interviewPreparations', {
      title: 'Round 1',
      questions: [{ id: 'q1', question: ' Why us? ', answerDraft: '', sortOrder: 0 }],
      checklist: [{ id: 'c1', text: 'Print CV', sortOrder: 0 }],
    })
    expect(record.status).toBe('preparing')
    expect(record.questions).toEqual([{ id: 'q1', question: 'Why us?', answerDraft: null, sortOrder: 0 }])
    expect(record.checklist).toEqual([{ id: 'c1', text: 'Print CV', done: false, sortOrder: 0 }])
    expect(errorCodes('interviewPreparations', { title: 'x', questions: [{ id: 'q1', question: '', sortOrder: 0 }] })).toEqual([
      'questions:itemFieldRequired',
    ])
    expect(errorCodes('interviewPreparations', { title: 'x', checklist: [{ id: 'c1', text: 'a', done: 'yes', sortOrder: 0 }] })).toEqual([
      'checklist:itemFieldInvalid',
    ])
    expect(
      errorCodes('interviewPreparations', {
        title: 'x',
        checklist: [
          { id: 'c1', text: 'a', sortOrder: 0 },
          { id: 'c1', text: 'b', sortOrder: 1 },
        ],
      }),
    ).toEqual(['checklist:itemDuplicateId'])
    expect(errorCodes('interviewPreparations', { title: 'x', status: 'blocked' })).toEqual(['status:unsupportedValue'])
  })

  it('Coffee Chat: new fields default to empty; follow-ups are a checklist; follow-up notes text is kept', () => {
    const { record } = make(createEmptyWorkspace(), 'coffeeChats', {
      meetingDate: '2026-12-20',
      followUpActions: 'Send thanks',
      followUps: [{ id: 'f1', text: 'Send thanks', done: true, sortOrder: 0 }],
      keyTakeaways: [' Ask early ', ''],
    })
    expect(record).toMatchObject({
      followUpActions: 'Send thanks',
      followUps: [{ id: 'f1', text: 'Send thanks', done: true, sortOrder: 0 }],
      keyTakeaways: ['Ask early'],
      generalNotes: null,
      contactId: null,
      companyId: null,
      roleId: null,
      knowledgeIds: [],
    })
  })

  it('Goal SMART fields are optional text', () => {
    const { record } = make(createEmptyWorkspace(), 'roadmapGoals', { title: 'G', specific: ' Land a data internship ' })
    expect(record).toMatchObject({ specific: 'Land a data internship', measurable: null, achievable: null, relevant: null })
  })
})

/* ------------------------------------------------------------------ */

describe('Roadmap Action enhancements (§4.6.2–§4.6.3)', () => {
  it('blocked is accepted for Actions only (Q5)', () => {
    const { ws, action, milestone } = withAction(createEmptyWorkspace(), { status: 'blocked' })
    expect(action.status).toBe('blocked')
    expect(errorCodes('roadmapGoals', { title: 'G', status: 'blocked' })).toEqual(['status:unsupportedValue'])
    expect(errorCodes('roadmapMilestones', { goalId: milestone.goalId, title: 'M', sortOrder: 0, status: 'blocked' }, ws)).toEqual([
      'status:unsupportedValue',
    ])
  })

  it('estimatedHours: non-negative whole number or empty (Q7)', () => {
    for (const ok of [0, 4, null]) expect(errorCodes('roadmapActions', { milestoneId: 'm', title: 'A', sortOrder: 0, estimatedHours: ok })).toEqual([])
    for (const bad of [-1, 2.5]) {
      expect(errorCodes('roadmapActions', { milestoneId: 'm', title: 'A', sortOrder: 0, estimatedHours: bad })).toEqual(['estimatedHours:intMin'])
    }
  })

  it('priority, startDate, and checklist are validated', () => {
    const base = { milestoneId: 'm', title: 'A', sortOrder: 0 }
    expect(errorCodes('roadmapActions', { ...base, priority: 'urgent' })).toEqual(['priority:unsupportedValue'])
    expect(errorCodes('roadmapActions', { ...base, priority: 'high', startDate: '2026-02-30' })).toEqual(['startDate:invalidDate'])
    expect(errorCodes('roadmapActions', { ...base, checklist: [{ id: 'c', text: 'Step', done: true, sortOrder: 0 }] })).toEqual([])
  })

  it('completedAt is set on completion, cleared when leaving it, set again on re-completion (R1)', () => {
    const { ws, action } = withAction(createEmptyWorkspace())
    expect(action.completedAt).toBeNull()

    const done = updateRecord(ws, 'roadmapActions', action.id, { status: 'completed' }, { now: T2 })
    expect(done.record.completedAt).toBe(T2.toISOString())

    const edited = updateRecord(done.workspace, 'roadmapActions', action.id, { title: 'Renamed' }, { now: T3 })
    expect(edited.record.completedAt).toBe(T2.toISOString()) // status unchanged → kept

    const reopened = updateRecord(edited.workspace, 'roadmapActions', action.id, { status: 'blocked' }, { now: T3 })
    expect(reopened.record.completedAt).toBeNull()

    const again = updateRecord(reopened.workspace, 'roadmapActions', action.id, { status: 'completed' }, { now: T3 })
    expect(again.record.completedAt).toBe(T3.toISOString())
  })

  it('completedAt: created completed → set; user input ignored; a V0.3 completed Action stays null when edited', () => {
    const created = withAction(createEmptyWorkspace(), { status: 'completed', completedAt: '2000-01-01T00:00:00.000Z' }, T2)
    expect(created.action.completedAt).toBe(T2.toISOString())

    const forged = updateRecord(created.ws, 'roadmapActions', created.action.id, { completedAt: null }, { now: T3 })
    expect(forged.changed).toBe(false)

    const legacy = { ...created.action, completedAt: null }
    const ws = { ...created.ws, roadmapActions: [legacy] }
    const edited = updateRecord(ws, 'roadmapActions', legacy.id, { description: 'note' }, { now: T3 })
    expect(edited.record.completedAt).toBeNull()
  })

  it('new Actions go last; reordering changes only sortOrder (§4.6.2b)', () => {
    const first = withAction(createEmptyWorkspace())
    const second = make(first.ws, 'roadmapActions', { milestoneId: first.milestone.id, title: 'Second' }, T2)
    expect(second.record.sortOrder).toBe(first.action.sortOrder + 1)
    const moved = moveRecord(second.ws, 'roadmapActions', second.record.id, 'up')
    const after = moved.workspace.roadmapActions.find((a) => a.id === second.record.id)
    expect(after.sortOrder).toBe(0)
    expect(after.updatedAt).toBe(second.record.updatedAt)
  })
})

/* ------------------------------------------------------------------ */

describe('Weekly Review (§4.6.5)', () => {
  it('weekStart must be a Monday', () => {
    expect(errorCodes('weeklyReviews', { weekStart: '2026-12-07' })).toEqual([]) // Monday
    expect(errorCodes('weeklyReviews', { weekStart: '2026-12-08' })).toEqual(['weekStart:weekStartNotMonday'])
  })

  it('one review per week: a second one is refused; editing the same one is fine', () => {
    const { ws, record } = make(createEmptyWorkspace(), 'weeklyReviews', { weekStart: '2026-12-07' })
    const duplicate = createRecord(ws, 'weeklyReviews', { weekStart: '2026-12-07' }, { now: T2, createId })
    expect(duplicate.ok).toBe(false)
    expect(duplicate.errors.map((e) => `${e.field}:${e.code}`)).toEqual(['weekStart:duplicateValue'])

    const other = make(ws, 'weeklyReviews', { weekStart: '2026-12-14' })
    expect(updateRecord(other.ws, 'weeklyReviews', record.id, { notes: 'ok' }, { now: T2 }).ok).toBe(true)
    const clash = updateRecord(other.ws, 'weeklyReviews', other.record.id, { weekStart: '2026-12-07' }, { now: T2 })
    expect(clash.ok).toBe(false)
  })

  it('an import with two reviews for the same week is rejected as a whole', () => {
    const { ws, record } = make(createEmptyWorkspace(), 'weeklyReviews', { weekStart: '2026-12-07' })
    const data = { ...ws, weeklyReviews: [record, { ...record, id: 'other' }] }
    const result = validateWorkspace(data)
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual([expect.objectContaining({ path: 'weeklyReviews[1]', field: 'weekStart' })])
  })
})

/* ------------------------------------------------------------------ */

describe('new references: delete clears links, keeps records and updatedAt (D7, D8)', () => {
  /** One target record per referenced collection, then one referencing record per new reference. */
  function seed() {
    let ws = createEmptyWorkspace()
    const targets = {}
    for (const collection of [...new Set(NEW_REFERENCES.map((r) => r.to))]) {
      const created = make(ws, collection, MINIMAL[collection])
      ws = created.ws
      targets[collection] = created.record.id
    }
    const holders = []
    for (const reference of NEW_REFERENCES) {
      const value = reference.many ? [targets[reference.to]] : targets[reference.to]
      if (reference.from === 'roadmapActions') {
        const created = withAction(ws, { [reference.field]: value })
        ws = created.ws
        holders.push({ reference, id: created.action.id })
      } else {
        const created = make(ws, reference.from, { ...MINIMAL[reference.from], [reference.field]: value })
        ws = created.ws
        holders.push({ reference, id: created.record.id })
      }
    }
    return { ws, targets, holders }
  }

  it.each(NEW_REFERENCES.map((r) => [`${r.from}.${r.field} → ${r.to}`, r]))('%s', (_name, reference) => {
    const { ws, targets, holders } = seed()
    const holder = holders.find((h) => h.reference === reference)
    const before = ws[reference.from].find((r) => r.id === holder.id)

    expect(countReferences(ws, reference.to, targets[reference.to])).toContainEqual(
      expect.objectContaining({ collection: reference.from, field: reference.field }),
    )
    const result = deleteRecord(ws, reference.to, targets[reference.to])
    expect(result.ok).toBe(true)
    expect(result.deleted).toEqual([]) // never cascades
    const after = result.workspace[reference.from].find((r) => r.id === holder.id)
    expect(after, 'record kept').toBeDefined()
    expect(after[reference.field]).toEqual(reference.many ? [] : null)
    expect(after.updatedAt).toBe(before.updatedAt)
    expect(validateWorkspace(result.workspace).ok).toBe(true)
  })

  it('a dangling new link rejects the whole import', () => {
    const { ws } = seed()
    for (const reference of NEW_REFERENCES) {
      const data = JSON.parse(JSON.stringify(ws))
      const record = data[reference.from][0]
      record[reference.field] = reference.many ? ['missing'] : 'missing'
      const result = validateWorkspace(data)
      expect(result.ok, `${reference.from}.${reference.field}`).toBe(false)
      expect(result.errors.some((e) => e.code === 'dangling_reference' && e.field === reference.field)).toBe(true)
    }
  })

  it('a schema 4 export with every new collection and link round-trips', () => {
    const { ws } = seed()
    const parsed = parseBackup(serializeWorkspace(ws))
    expect(parsed.ok).toBe(true)
    expect(parsed.summary.schemaVersion).toBe(4)
    expect(parsed.workspace).toEqual(JSON.parse(serializeWorkspace(ws)))
    for (const collection of V4_COLLECTIONS) expect(parsed.summary.counts[collection], collection).toBe(ws[collection].length)
  })
})
