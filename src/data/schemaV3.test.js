/**
 * V0.3 data model (07 §3.3, §3.4, §5; 08 §3, §5; D15–D18): schema 3, the
 * v2 → v3 migration, Career Roadmap (sort order, cascade delete, Inbox links),
 * Coffee Chat records and selectedQuestions, custom and built-in questions,
 * favourites, and import/export.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { BUILTIN_QUESTIONS, isBuiltinQuestionKey, selectedQuestionText } from '../config/coffeeChatQuestions.js'
import { setActiveLocale, translate } from '../i18n/index.js'
import { buildDeleteMessage } from '../selectors/references.js'
import { toV1Workspace, toV2Workspace, v4FieldsNotDefault, withoutV4Fields } from '../test/v1Fixture.js'
import { countRecords, parseBackup, serializeWorkspace } from './backup.js'
import { buildDemoWorkspace } from './demoData.js'
import { migrateWorkspace } from './migrations.js'
import { COLLECTIONS, QUESTION_TOPICS, SCHEMA_VERSION, createDefaultSettings, createEmptyWorkspace } from './schema.js'
import { normalizeRecord, validateRecord, validateSettings, validateWorkspace } from './validators.js'
import {
  countCascade,
  countReferences,
  createRecord,
  deleteRecord,
  moveRecord,
  setBuiltinQuestionFavorite,
  sortedSiblings,
  updateRecord,
} from './workspaceOps.js'

const T1 = new Date('2026-12-09T01:00:00.000Z')
const T2 = new Date('2026-12-10T01:00:00.000Z')
const V3_COLLECTIONS = ['roadmapGoals', 'roadmapMilestones', 'roadmapActions', 'coffeeChats', 'coffeeChatQuestions']

let n = 0
const createId = () => `id-${++n}`
const demo = () => buildDemoWorkspace({ now: T1, today: '2026-12-09', createId, locale: 'en' })

/** Creates a record and returns { ws, record }; fails the test on validation errors. */
function make(ws, collection, input, now = T1) {
  const result = createRecord(ws, collection, input, { now, createId })
  expect(result.errors ?? [], `${collection} ${JSON.stringify(input)}`).toEqual([])
  return { ws: result.workspace, record: result.record }
}

const errorCodes = (collection, input, workspace) =>
  validateRecord(collection, normalizeRecord(collection, input), { workspace }).map((e) => `${e.field}:${e.code}`)

/** Goal G with milestones M1, M2 (M1 has actions A1, A2; M2 has A3), and goal H with milestone M3 (action A4). */
function roadmap() {
  let ws = createEmptyWorkspace()
  const out = {}
  const add = (name, collection, input) => {
    const created = make(ws, collection, input)
    ws = created.ws
    out[name] = created.record
  }
  add('inbox', 'inboxItems', { content: 'Goal idea' })
  add('G', 'roadmapGoals', { title: 'Data internship', linkedInboxItemIds: [out.inbox.id] })
  add('H', 'roadmapGoals', { title: 'Consulting', linkedInboxItemIds: [out.inbox.id] })
  add('M1', 'roadmapMilestones', { goalId: out.G.id, title: 'Skills' })
  add('M2', 'roadmapMilestones', { goalId: out.G.id, title: 'Portfolio' })
  add('M3', 'roadmapMilestones', { goalId: out.H.id, title: 'Chats' })
  add('A1', 'roadmapActions', { milestoneId: out.M1.id, title: 'SQL course' })
  add('A2', 'roadmapActions', { milestoneId: out.M1.id, title: 'Python practice' })
  add('A3', 'roadmapActions', { milestoneId: out.M2.id, title: 'Case study' })
  add('A4', 'roadmapActions', { milestoneId: out.M3.id, title: 'Prepare questions' })
  return { ws, ...out }
}

afterEach(() => setActiveLocale('en'))

/* ------------------------------------------------------------------ */

describe('schema 3 basics', () => {
  it('is version 3 or later; an empty workspace has the V0.3 collections and default settings', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(3)
    const ws = createEmptyWorkspace()
    for (const collection of V3_COLLECTIONS) {
      expect(COLLECTIONS).toContain(collection)
      expect(ws[collection]).toEqual([])
    }
    expect(ws.settings).toEqual(createDefaultSettings())
    expect(ws.settings.favoriteBuiltinQuestionKeys).toEqual([])
    expect(validateWorkspace(ws).ok).toBe(true)
  })

  it('the language preference is not part of the workspace (meta only)', () => {
    expect(JSON.stringify(createEmptyWorkspace())).not.toMatch(/locale/)
  })
})

describe('migration 2 → 3 (08 §3.2)', () => {
  const v2 = () => toV2Workspace(demo())

  it('adds the V0.3 collections and favourites without touching records or mutating the input', () => {
    const input = v2()
    const snapshot = JSON.stringify(input)
    const result = migrateWorkspace(input)
    expect(result).toMatchObject({ ok: true, fromVersion: 2 })
    expect(result.data.schemaVersion).toBe(SCHEMA_VERSION)
    for (const collection of V3_COLLECTIONS) expect(result.data[collection]).toEqual([])
    expect(result.data.settings.favoriteBuiltinQuestionKeys).toEqual([])
    expect(result.data.settings.opportunityEvaluationWeights).toEqual(input.settings.opportunityEvaluationWeights)
    expect(result.data.lastUpdatedAt).toBe(input.lastUpdatedAt)
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('keeps every V0.2 record, id, and timestamp; the result validates', () => {
    const input = v2()
    const validated = validateWorkspace(migrateWorkspace(input).data)
    expect(validated.errors).toEqual([])
    for (const collection of Object.keys(input).filter((key) => Array.isArray(input[key]))) {
      // Exactly the stored records, plus the V0.4 fields at their defaults (nothing else added).
      expect(withoutV4Fields(collection, validated.workspace[collection]), collection).toEqual(input[collection])
      expect(v4FieldsNotDefault(collection, validated.workspace[collection]), collection).toEqual([])
    }
  })

  it('keeps custom evaluation weights', () => {
    const input = v2()
    input.settings.opportunityEvaluationWeights = { interest: 40, skillMatch: 30, careerValue: 30, workingConditions: 0, applicationFeasibility: 0 }
    expect(validateWorkspace(migrateWorkspace(input).data).workspace.settings.opportunityEvaluationWeights.interest).toBe(40)
  })

  it('V0.1 data migrates through 2 to 3 (and on to the current version) in one go', () => {
    const result = migrateWorkspace(toV1Workspace(demo()))
    expect(result).toMatchObject({ ok: true, fromVersion: 1 })
    expect(result.data.schemaVersion).toBe(SCHEMA_VERSION)
    expect(validateWorkspace(result.data).ok).toBe(true)
  })

  it('is safe to repeat, and an invalid settings value is still rejected afterwards', () => {
    const once = migrateWorkspace(v2()).data
    expect(migrateWorkspace(once).data).toBe(once)
    const broken = { ...v2(), settings: 'oops' }
    expect(validateWorkspace(migrateWorkspace(broken).data).ok).toBe(false)
  })
})

/* ------------------------------------------------------------------ */
/* Career Roadmap                                                      */
/* ------------------------------------------------------------------ */

describe('Roadmap records (07 §3.3)', () => {
  it('defaults and required fields', () => {
    const { ws, G, M1, A1 } = roadmap()
    expect(G).toMatchObject({ status: 'not_started', targetDate: null, description: null })
    expect(M1).toMatchObject({ status: 'not_started', sortOrder: 0 })
    expect(A1).toMatchObject({ status: 'not_started', dueDate: null, sortOrder: 0 })
    expect(errorCodes('roadmapGoals', {})).toEqual(['title:required'])
    expect(errorCodes('roadmapMilestones', { title: 'x', sortOrder: 0 })).toEqual(['goalId:required'])
    expect(errorCodes('roadmapActions', { title: 'x', sortOrder: 0 })).toEqual(['milestoneId:required'])
    expect(errorCodes('roadmapGoals', { title: 'x', status: 'done', targetDate: '2026-13-01' })).toEqual([
      'targetDate:invalidDate',
      'status:unsupportedValue',
    ])
    expect(errorCodes('roadmapMilestones', { goalId: 'missing', title: 'x', sortOrder: 0 }, ws)).toEqual(['goalId:danglingReference'])
    expect(errorCodes('roadmapMilestones', { goalId: G.id, title: 'x', sortOrder: -1 }, ws)).toEqual(['sortOrder:intMin'])
    expect(errorCodes('roadmapGoals', { title: 'x', linkedInboxItemIds: ['nope'] }, ws)).toEqual(['linkedInboxItemIds:danglingReference'])
  })

  it('new milestones/actions go last under their own parent; sortOrder input is ignored', () => {
    const { ws, G, H, M1, M2, M3, A1, A2, A3 } = roadmap()
    expect([M1.sortOrder, M2.sortOrder, M3.sortOrder]).toEqual([0, 1, 0])
    expect([A1.sortOrder, A2.sortOrder, A3.sortOrder]).toEqual([0, 1, 0])
    const extra = make(ws, 'roadmapMilestones', { goalId: G.id, title: 'Apply', sortOrder: 99 }).record
    expect(extra.sortOrder).toBe(2)
    expect(sortedSiblings(ws, 'roadmapMilestones', H.id).map((m) => m.id)).toEqual([M3.id])
  })

  it('editing keeps sortOrder; moving to another parent puts the record last there', () => {
    const { ws, H, M1 } = roadmap()
    const edited = updateRecord(ws, 'roadmapMilestones', M1.id, { title: 'Skills v2', sortOrder: 7 }, { now: T2 })
    expect(edited.record).toMatchObject({ title: 'Skills v2', sortOrder: 0, updatedAt: T2.toISOString() })
    const unchanged = updateRecord(ws, 'roadmapMilestones', M1.id, { sortOrder: 5 }, { now: T2 })
    expect(unchanged.changed).toBe(false)
    const moved = updateRecord(ws, 'roadmapMilestones', M1.id, { goalId: H.id }, { now: T2 })
    expect(moved.record.sortOrder).toBe(1)
  })

  it('moving a milestone to another goal keeps its actions and their order; the order survives export/import', () => {
    const { ws, G, H, M1, A1, A2 } = roadmap()
    const swapped = moveRecord(ws, 'roadmapActions', A2.id, 'up').workspace // M1: A2, A1
    const moved = updateRecord(swapped, 'roadmapMilestones', M1.id, { goalId: H.id }, { now: T2 })
    expect(moved.ok).toBe(true)
    const after = moved.workspace
    expect(sortedSiblings(after, 'roadmapMilestones', H.id).map((m) => m.id).at(-1)).toBe(M1.id)
    expect(sortedSiblings(after, 'roadmapActions', M1.id).map((a) => a.id)).toEqual([A2.id, A1.id])
    expect(after.roadmapActions).toHaveLength(ws.roadmapActions.length)
    // Deleting the old goal no longer touches the moved milestone or its actions.
    const deleted = deleteRecord(after, 'roadmapGoals', G.id).workspace
    expect(sortedSiblings(deleted, 'roadmapActions', M1.id).map((a) => a.id)).toEqual([A2.id, A1.id])

    const parsed = parseBackup(serializeWorkspace(after))
    expect(parsed.ok).toBe(true)
    for (const collection of ['roadmapMilestones', 'roadmapActions']) {
      expect(parsed.workspace[collection].map((r) => [r.id, r.sortOrder])).toEqual(after[collection].map((r) => [r.id, r.sortOrder]))
    }
    expect(sortedSiblings(parsed.workspace, 'roadmapMilestones', H.id).map((m) => m.id)).toEqual(
      sortedSiblings(after, 'roadmapMilestones', H.id).map((m) => m.id),
    )
  })

  it('moveRecord swaps neighbours, renumbers, and never changes updatedAt (D16)', () => {
    const { ws, G, M1, M2 } = roadmap()
    const third = make(ws, 'roadmapMilestones', { goalId: G.id, title: 'Apply' }, T2)
    const before = third.ws
    const down = moveRecord(before, 'roadmapMilestones', M1.id, 'down')
    expect(down.changed).toBe(true)
    expect(sortedSiblings(down.workspace, 'roadmapMilestones', G.id).map((m) => m.title)).toEqual(['Portfolio', 'Skills', 'Apply'])
    for (const record of down.workspace.roadmapMilestones) {
      const old = before.roadmapMilestones.find((m) => m.id === record.id)
      expect(record.updatedAt).toBe(old.updatedAt)
      expect(record.title).toBe(old.title)
    }
    expect(moveRecord(before, 'roadmapMilestones', M1.id, 'up')).toMatchObject({ ok: true, changed: false })
    expect(moveRecord(before, 'roadmapMilestones', third.record.id, 'down')).toMatchObject({ ok: true, changed: false })
    expect(moveRecord(before, 'roadmapMilestones', M2.id, 'sideways')).toMatchObject({ ok: true, changed: false })
    expect(moveRecord(before, 'roadmapMilestones', 'missing', 'up')).toMatchObject({ ok: false, notFound: true })
    expect(moveRecord(before, 'roadmapGoals', G.id, 'up')).toMatchObject({ ok: false, notFound: true }) // goals are not ordered
  })

  it('moveRecord repairs duplicate sortOrders (e.g. from an edited backup)', () => {
    const { ws, G, M1, M2 } = roadmap()
    const tied = { ...ws, roadmapMilestones: ws.roadmapMilestones.map((m) => (m.goalId === G.id ? { ...m, sortOrder: 4 } : m)) }
    const moved = moveRecord(tied, 'roadmapMilestones', M2.id, 'up')
    expect(sortedSiblings(moved.workspace, 'roadmapMilestones', G.id).map((m) => [m.id, m.sortOrder])).toEqual([
      [M2.id, 0],
      [M1.id, 1],
    ])
  })
})

describe('Roadmap cascade delete (07 §3.3, 08 §3.3)', () => {
  it('deleting a goal deletes its milestones and their actions, and nothing else', () => {
    const { ws, G, H, M3, A4 } = roadmap()
    expect(countCascade(ws, 'roadmapGoals', G.id)).toEqual([
      { collection: 'roadmapMilestones', count: 2 },
      { collection: 'roadmapActions', count: 3 },
    ])
    const result = deleteRecord(ws, 'roadmapGoals', G.id)
    expect(result.deleted).toEqual(countCascade(ws, 'roadmapGoals', G.id))
    expect(result.cleared).toEqual([])
    expect(result.workspace.roadmapGoals.map((g) => g.id)).toEqual([H.id])
    expect(result.workspace.roadmapMilestones.map((m) => m.id)).toEqual([M3.id])
    expect(result.workspace.roadmapActions.map((a) => a.id)).toEqual([A4.id])
    expect(validateWorkspace(result.workspace).ok).toBe(true)
  })

  it('deleting a milestone deletes only its actions; deleting an action deletes only itself', () => {
    const { ws, M1, A2, A3 } = roadmap()
    expect(countCascade(ws, 'roadmapMilestones', M1.id)).toEqual([{ collection: 'roadmapActions', count: 2 }])
    const result = deleteRecord(ws, 'roadmapMilestones', M1.id)
    expect(result.workspace.roadmapActions.map((a) => a.title)).toEqual(['Case study', 'Prepare questions'])
    expect(result.workspace.roadmapMilestones).toHaveLength(2)
    expect(countCascade(ws, 'roadmapActions', A2.id)).toEqual([])
    expect(deleteRecord(ws, 'roadmapActions', A3.id).deleted).toEqual([])
  })

  it('cascaded records are not reported as cleared links', () => {
    const { ws, G } = roadmap()
    expect(countReferences(ws, 'roadmapGoals', G.id)).toEqual([])
  })

  it('deleting an Inbox item only clears Goal links, without touching updatedAt', () => {
    const { ws, inbox, G, H } = roadmap()
    expect(countReferences(ws, 'inboxItems', inbox.id)).toEqual([{ collection: 'roadmapGoals', field: 'linkedInboxItemIds', count: 2 }])
    expect(countCascade(ws, 'inboxItems', inbox.id)).toEqual([])
    const result = deleteRecord(ws, 'inboxItems', inbox.id)
    expect(result.cleared).toEqual([{ collection: 'roadmapGoals', field: 'linkedInboxItemIds', count: 2 }])
    expect(result.workspace.roadmapGoals).toEqual([
      { ...G, linkedInboxItemIds: [] },
      { ...H, linkedInboxItemIds: [] },
    ])
  })

  it('a missing record is reported, not deleted', () => {
    expect(deleteRecord(roadmap().ws, 'roadmapGoals', 'nope')).toEqual({ ok: false, notFound: true })
    expect(countCascade(roadmap().ws, 'roadmapGoals', 'nope')).toEqual([])
  })

  it('the delete confirmation lists what will be deleted with it', () => {
    const { ws, G, inbox } = roadmap()
    expect(buildDeleteMessage('roadmapGoals', countReferences(ws, 'roadmapGoals', G.id), countCascade(ws, 'roadmapGoals', G.id))).toBe(
      'This goal and its 2 milestones and 3 actions will be permanently deleted.',
    )
    expect(buildDeleteMessage('inboxItems', countReferences(ws, 'inboxItems', inbox.id))).toBe(
      '2 goals are linked to this inbox item. The links will be removed; those records will be kept. This inbox item will be permanently deleted.',
    )
    setActiveLocale('zh-TW')
    expect(buildDeleteMessage('roadmapGoals', [], countCascade(ws, 'roadmapGoals', G.id))).toBe('此目標及其下的2個里程碑和3個行動將被永久刪除。')
  })
})

/* ------------------------------------------------------------------ */
/* Coffee Chat                                                         */
/* ------------------------------------------------------------------ */

const question = (overrides = {}) => ({ id: 'q1', builtinKey: null, text: 'What tools do you use?', answer: null, sortOrder: 0, ...overrides })

describe('Coffee Chat records (07 §3.4 B, D18)', () => {
  it('defaults, required date, optional time and type', () => {
    const { record } = make(createEmptyWorkspace(), 'coffeeChats', { meetingDate: '2026-12-20' })
    expect(record).toMatchObject({ status: 'planned', meetingType: null, meetingTime: null, selectedQuestions: [], contactName: null })
    expect(errorCodes('coffeeChats', {})).toEqual(['meetingDate:required'])
    expect(errorCodes('coffeeChats', { meetingDate: '2026-12-20', meetingTime: '25:00', meetingType: 'phone', status: 'done' })).toEqual([
      'meetingTime:invalidTime',
      'meetingType:unsupportedValue',
      'status:unsupportedValue',
    ])
    expect(errorCodes('coffeeChats', { meetingDate: '2026-12-20', meetingTime: '19:30', meetingType: 'in_person' })).toEqual([])
  })

  it('selectedQuestions: snapshots are trimmed; unknown item keys are dropped', () => {
    const normalized = normalizeRecord('coffeeChats', {
      meetingDate: '2026-12-20',
      selectedQuestions: [question({ text: '  Q?  ', answer: '   ', extra: 'x', sortOrder: '2' })],
    })
    expect(normalized.selectedQuestions).toEqual([{ id: 'q1', builtinKey: null, text: 'Q?', answer: null, sortOrder: 2 }])
  })

  it('selectedQuestions: invalid lists are rejected with the item and part named', () => {
    const codes = (selectedQuestions) => errorCodes('coffeeChats', { meetingDate: '2026-12-20', selectedQuestions })
    expect(codes([question(), question({ id: 'q2', builtinKey: 'career_path.journey', answer: 'Yes', sortOrder: 1 })])).toEqual([])
    expect(codes('not a list')).toEqual(['selectedQuestions:mustBeObjectList'])
    expect(codes(['text'])).toEqual(['selectedQuestions:itemNotObject'])
    expect(codes([question({ text: '' })])).toEqual(['selectedQuestions:itemFieldRequired'])
    expect(codes([question({ id: null })])).toEqual(['selectedQuestions:itemFieldRequired'])
    expect(codes([question({ sortOrder: -1 })])).toEqual(['selectedQuestions:itemFieldInvalid'])
    expect(codes([question({ sortOrder: 1.5 })])).toEqual(['selectedQuestions:itemFieldInvalid'])
    expect(codes([question({ answer: 42 })])).toEqual(['selectedQuestions:itemFieldInvalid'])
    expect(codes([question(), question({ sortOrder: 1 })])).toEqual(['selectedQuestions:itemDuplicateId'])

    const [error] = validateRecord('coffeeChats', normalizeRecord('coffeeChats', { meetingDate: '2026-12-20', selectedQuestions: [question(), question({ id: 'q2', text: null })] }))
    expect(error.message).toBe('Questions: item 2 is missing its question text.')
    setActiveLocale('zh-TW')
    const [zh] = validateRecord('coffeeChats', normalizeRecord('coffeeChats', { meetingDate: '2026-12-20', selectedQuestions: [question({ sortOrder: -3 })] }))
    expect(zh.message).toBe('題目：第1項的順序無效。')
  })

  it('a retired built-in key is accepted; its snapshot text is shown', () => {
    expect(errorCodes('coffeeChats', { meetingDate: '2026-12-20', selectedQuestions: [question({ builtinKey: 'retired.key' })] })).toEqual([])
    expect(selectedQuestionText(question({ builtinKey: 'retired.key', text: 'Old text' }))).toBe('Old text')
  })

  it('built-in questions follow the interface language; custom ones keep their text (D17)', () => {
    // The stored snapshot (older wording) is only a fallback: the dictionary text wins.
    const builtin = question({ builtinKey: 'career_path.journey', text: '你是怎麼走到現在這個職位的？' })
    expect(selectedQuestionText(builtin)).toBe('How did you get to your current role?')
    setActiveLocale('zh-TW')
    expect(selectedQuestionText(builtin)).toBe('您是怎麼走到現在這個職位的？')
    expect(selectedQuestionText(question({ text: 'What tools do you use?' }))).toBe('What tools do you use?')
  })

  it('deleting a custom question keeps the snapshots in existing chats', () => {
    let ws = createEmptyWorkspace()
    const custom = make(ws, 'coffeeChatQuestions', { text: 'What tools do you use?', topic: 'role_responsibilities' })
    ws = custom.ws
    const chat = make(ws, 'coffeeChats', { meetingDate: '2026-12-20', selectedQuestions: [question({ answer: 'SQL and dbt' })] })
    const result = deleteRecord(chat.ws, 'coffeeChatQuestions', custom.record.id)
    expect(result.cleared).toEqual([])
    expect(result.workspace.coffeeChats[0].selectedQuestions[0]).toMatchObject({ text: 'What tools do you use?', answer: 'SQL and dbt' })
  })

  it('a Coffee Chat is deleted on its own', () => {
    const { ws, record } = make(demo(), 'coffeeChats', { meetingDate: '2026-12-20' })
    const result = deleteRecord(ws, 'coffeeChats', record.id)
    expect(result).toMatchObject({ cleared: [], deleted: [] })
    // V0.4: collections that may link to a Coffee Chat are re-checked (a new array),
    // but every record that did not link to it is the very same object.
    for (const collection of COLLECTIONS.filter((c) => c !== 'coffeeChats')) {
      expect(result.workspace[collection], collection).toHaveLength(ws[collection].length)
      result.workspace[collection].forEach((record, index) => expect(record, `${collection}[${index}]`).toBe(ws[collection][index]))
    }
  })
})

describe('question bank (07 §3.4 A, D15)', () => {
  it('custom questions: text required, topic defaults to other, not a favourite', () => {
    const { record } = make(createEmptyWorkspace(), 'coffeeChatQuestions', { text: '  What should I ask?  ' })
    expect(record).toMatchObject({ text: 'What should I ask?', topic: 'other', favorite: false })
    expect(errorCodes('coffeeChatQuestions', { text: ' ' })).toEqual(['text:required'])
    expect(errorCodes('coffeeChatQuestions', { text: 'x', topic: 'gossip' })).toEqual(['topic:unsupportedValue'])
  })

  it('built-in questions have unique stable keys and valid topics, covering every topic', () => {
    const keys = BUILTIN_QUESTIONS.map((q) => q.key)
    expect(new Set(keys).size).toBe(keys.length)
    const topics = QUESTION_TOPICS.map((t) => t.value)
    for (const q of BUILTIN_QUESTIONS) expect(topics).toContain(q.topic)
    for (const topic of topics) expect(BUILTIN_QUESTIONS.some((q) => q.topic === topic), topic).toBe(true)
  })

  it('uses the reviewed wording (P3 question bank review)', () => {
    const text = (locale, key) => translate(locale, `builtinQuestions.${key}`)
    expect(text('en', 'career_path.first_job')).toBe('If you could go back to your first job, what would you do differently?')
    expect(text('zh-TW', 'career_path.first_job')).toBe('如果回到第一份工作，您會做哪些不同的選擇？')
    expect(text('zh-TW', 'culture.thrive')).toBe('什麼樣的人在貴公司會發展得比較好？')
    expect(text('zh-TW', 'culture.feedback')).toBe('貴公司如何進行回饋與成長相關的討論？')
    expect(text('zh-TW', 'role.success')).toBe('您的職位如何衡量工作是否成功？')
    // Polite address throughout: 您 for the person, 貴公司 for their company; never 你／您們.
    const informal = BUILTIN_QUESTIONS.filter((q) => /你|您們/.test(text('zh-TW', q.key)))
    expect(informal.map((q) => q.key)).toEqual([])
  })

  it('favourite built-in questions are stored in settings, de-duplicated, without touching records', () => {
    const ws = demo()
    const key = 'industry.trends'
    const added = setBuiltinQuestionFavorite(ws, key, true)
    expect(added.changed).toBe(true)
    expect(added.workspace.settings.favoriteBuiltinQuestionKeys).toContain(key)
    for (const collection of COLLECTIONS) expect(added.workspace[collection]).toBe(ws[collection])
    expect(setBuiltinQuestionFavorite(added.workspace, key, true).changed).toBe(false)
    const removed = setBuiltinQuestionFavorite(added.workspace, key, false)
    expect(removed.workspace.settings.favoriteBuiltinQuestionKeys).not.toContain(key)
    expect(removed.workspace.settings.opportunityEvaluationWeights).toEqual(ws.settings.opportunityEvaluationWeights)
    expect(setBuiltinQuestionFavorite(ws, 'not.a.question', true).ok).toBe(false)
    expect(isBuiltinQuestionKey(key)).toBe(true)
  })

  it('validateSettings: favourites missing → []; duplicates removed; invalid → error', () => {
    expect(validateSettings({ favoriteBuiltinQuestionKeys: ['a', 'a', 'b'] }).settings.favoriteBuiltinQuestionKeys).toEqual(['a', 'b'])
    expect(validateSettings({}).settings.favoriteBuiltinQuestionKeys).toEqual([])
    for (const bad of ['a', [1], [''], {}]) {
      expect(validateSettings({ favoriteBuiltinQuestionKeys: bad }).errors.map((e) => e.field), JSON.stringify(bad)).toEqual(['favoriteBuiltinQuestionKeys'])
    }
    const ws = { ...createEmptyWorkspace(), settings: { ...createDefaultSettings(), favoriteBuiltinQuestionKeys: [null] } }
    expect(validateWorkspace(ws).ok).toBe(false)
  })
})

/* ------------------------------------------------------------------ */
/* Import / export (07 §5)                                             */
/* ------------------------------------------------------------------ */

describe('import / export with V0.3 data', () => {
  it('a V0.3 export round-trips Roadmap, Coffee Chats, questions, and favourites', () => {
    const ws = demo()
    for (const collection of V3_COLLECTIONS) expect(ws[collection].length, collection).toBeGreaterThan(0)
    const parsed = parseBackup(serializeWorkspace(ws))
    expect(parsed.ok).toBe(true)
    expect(parsed.workspace).toEqual(JSON.parse(serializeWorkspace(ws)))
    expect(parsed.summary.counts).toEqual(countRecords(ws))
    expect(parsed.summary.counts.roadmapActions).toBe(ws.roadmapActions.length)
  })

  it('a V0.2 backup imports with empty V0.3 collections', () => {
    const parsed = parseBackup(JSON.stringify(toV2Workspace(demo())))
    expect(parsed.ok).toBe(true)
    expect(parsed.summary.schemaVersion).toBe(SCHEMA_VERSION)
    for (const collection of V3_COLLECTIONS) expect(parsed.summary.counts[collection]).toBe(0)
  })

  it('orphans, bad question lists, and bad enums reject the whole file', () => {
    const ws = demo()
    const cases = {
      orphanMilestone: { ...ws, roadmapMilestones: [...ws.roadmapMilestones, { ...ws.roadmapMilestones[0], id: 'x1', goalId: 'gone' }] },
      orphanAction: { ...ws, roadmapActions: [{ ...ws.roadmapActions[0], milestoneId: 'gone' }] },
      badQuestions: { ...ws, coffeeChats: [{ ...ws.coffeeChats[0], selectedQuestions: [{ id: 'q', text: '', sortOrder: 0 }] }] },
      badStatus: { ...ws, roadmapGoals: [{ ...ws.roadmapGoals[0], status: 'done' }] },
      missingCollection: (({ coffeeChats: _omit, ...rest }) => rest)(ws),
    }
    for (const [name, data] of Object.entries(cases)) {
      const parsed = parseBackup(JSON.stringify(data))
      expect(parsed.ok, name).toBe(false)
      expect(parsed.errors.length, name).toBeGreaterThan(0)
    }
  })
})
