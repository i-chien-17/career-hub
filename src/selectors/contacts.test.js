/**
 * Contact selectors (V0.4 F03: FR-CM-02–05, FR-CM-07–10; D3) and the
 * coffee chat follow-ups / roadmap helpers used with them (FR-CH-04, FR-CH-12).
 */
import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { createRecord, deleteRecord, updateRecord } from '../data/workspaceOps.js'
import {
  addFollowUp,
  chatFollowUps,
  chatRoadmapActions,
  existingActionsForFollowUp,
  filterChats,
  DEFAULT_CHAT_QUERY,
  moveFollowUp,
  removeFollowUp,
  toggleFollowUp,
} from './coffeeChats.js'
import {
  DEFAULT_CONTACT_QUERY,
  contactChats,
  contactCompany,
  contactDefaultsFromChat,
  contactDefaultsFromInbox,
  contactHref,
  countContactChats,
  filterContacts,
  findSimilarContacts,
  hasActiveContactFilters,
  linkChatToContact,
  parseContactQuery,
  pendingContactLink,
  similarNames,
  snapshotChanges,
  snapshotFromContact,
  sortContacts,
  suggestContactForChat,
  toContactSearchParams,
} from './contacts.js'
import { actionPlace, milestoneChoices } from './roadmap.js'

const T = new Date('2026-12-11T01:00:00.000Z')
let n = 0
const createId = () => `c-${++n}`

function add(ws, collection, input, now = T) {
  const result = createRecord(ws, collection, input, { now, createId })
  expect(result.errors ?? []).toEqual([])
  return [result.workspace, result.record]
}

function sample() {
  let ws = createEmptyWorkspace()
  let acme, amy, ben, chatA, chatB, chatC
  ;[ws, acme] = add(ws, 'companies', { name: 'Acme Bank' })
  ;[ws, amy] = add(ws, 'contacts', { name: 'Amy Chen', companyId: acme.id, jobTitle: 'Analyst', tags: ['Mentor'] })
  ;[ws, ben] = add(ws, 'contacts', { name: 'ben lee', companyName: 'Globex', jobTitle: 'Engineer' }, new Date('2026-12-12T00:00:00Z'))
  ;[ws, chatA] = add(ws, 'coffeeChats', { contactName: 'Amy Chen', meetingDate: '2026-11-01', contactId: amy.id })
  ;[ws, chatB] = add(ws, 'coffeeChats', { contactName: 'Amy', meetingDate: '2026-12-01', contactId: amy.id })
  ;[ws, chatC] = add(ws, 'coffeeChats', { contactName: 'chen amy', company: 'Acme', meetingDate: '2026-12-05' })
  return { ws, acme, amy, ben, chatA, chatB, chatC }
}

const ids = (records) => records.map((record) => record.id)

describe('contactCompany', () => {
  it('prefers the company text, then the linked company name', () => {
    const { ws, amy, ben } = sample()
    expect(contactCompany(ws, amy)).toBe('Acme Bank')
    expect(contactCompany(ws, ben)).toBe('Globex')
    expect(contactCompany(ws, { ...amy, companyName: 'Acme (Taipei)' })).toBe('Acme (Taipei)')
    expect(contactCompany(ws, { ...amy, companyId: 'missing' })).toBe('')
  })
})

describe('similar names (FR-CM-09)', () => {
  it('ignores case, spaces, punctuation, full-width forms, and word order', () => {
    for (const [a, b] of [
      ['Amy Chen', 'amy  chen'],
      ['Amy Chen', 'Chen Amy'],
      ['Amy Chen', 'Amy-Chen'],
      ['陳 小明', '陳小明'],
      ['ＡＭＹ　Ｃｈｅｎ', 'amy chen'],
    ]) {
      expect(similarNames(a, b), `${a} / ${b}`).toBe(true)
    }
  })

  it('does not match different or empty names', () => {
    for (const [a, b] of [
      ['Amy Chen', 'Amy'],
      ['Amy Chen', 'Amy Cheng'],
      ['陳小明', '陳小華'],
      ['', ''],
      ['  ', 'Amy'],
    ]) {
      expect(similarNames(a, b), `${a} / ${b}`).toBe(false)
    }
  })

  it('is only a hint: names are stored as typed and nothing is changed or merged', () => {
    let { ws } = sample()
    let typed
    ;[ws, typed] = add(ws, 'contacts', { name: 'chen,  AMY' })
    expect(typed.name).toBe('chen,  AMY')
    const before = structuredClone(ws)
    expect(findSimilarContacts(ws, 'Amy Chen').map((c) => c.name)).toEqual(['Amy Chen', 'chen,  AMY'])
    expect(ws).toEqual(before)
    expect(ws.contacts).toHaveLength(3)
  })

  it('finds similar contacts, except the one being edited', () => {
    const { ws, amy } = sample()
    expect(ids(findSimilarContacts(ws, 'chen, amy'))).toEqual([amy.id])
    expect(findSimilarContacts(ws, 'Amy Chen', amy.id)).toEqual([])
  })
})

describe('list query (FR-CM-02)', () => {
  it('parses, serializes, and reports active filters', () => {
    expect(parseContactQuery(new URLSearchParams('q=amy&tag=x&sort=added'))).toEqual({ q: 'amy', tag: 'x', sort: 'added' })
    expect(parseContactQuery(new URLSearchParams('sort=nope&q=%20'))).toEqual(DEFAULT_CONTACT_QUERY)
    expect(toContactSearchParams({ ...DEFAULT_CONTACT_QUERY, tag: 'x' }).toString()).toBe('tag=x')
    expect(hasActiveContactFilters(DEFAULT_CONTACT_QUERY)).toBe(false)
    expect(hasActiveContactFilters({ ...DEFAULT_CONTACT_QUERY, sort: 'added' })).toBe(false)
    expect(hasActiveContactFilters({ ...DEFAULT_CONTACT_QUERY, q: 'a' })).toBe(true)
    expect(contactHref('x')).toBe('/contacts/x')
  })

  it('searches name, company text, linked company, job title, and tags', () => {
    const { ws, amy, ben } = sample()
    const run = (q, tag = '') => ids(filterContacts(ws, ws.contacts, { ...DEFAULT_CONTACT_QUERY, q, tag }))
    expect(run('acme')).toEqual([amy.id])
    expect(run('globex')).toEqual([ben.id])
    expect(run('ENGINEER')).toEqual([ben.id])
    expect(run('mentor')).toEqual([amy.id])
    expect(run('amy analyst')).toEqual([amy.id])
    expect(run('amy globex')).toEqual([])
    expect(run('', 'MENTOR')).toEqual([amy.id])
  })

  it('sorts by name (case-insensitive), added, or updated', () => {
    const { ws, amy, ben } = sample()
    expect(ids(sortContacts(ws.contacts, 'name'))).toEqual([amy.id, ben.id])
    expect(ids(sortContacts(ws.contacts, 'added'))).toEqual([ben.id, amy.id])
  })
})

describe('coffee chats of a contact (FR-CM-03/04/08)', () => {
  it('lists linked chats, latest meeting first, and counts them', () => {
    const { ws, amy, ben, chatA, chatB } = sample()
    expect(ids(contactChats(ws, amy.id))).toEqual([chatB.id, chatA.id])
    expect(contactChats(ws, ben.id)).toEqual([])
    expect(countContactChats(ws).get(amy.id)).toBe(2)
  })

  it('deleting a contact keeps its chats and their snapshot, clearing contactId only', () => {
    const { ws, amy, chatA } = sample()
    const result = deleteRecord(ws, 'contacts', amy.id)
    const chat = result.workspace.coffeeChats.find((c) => c.id === chatA.id)
    expect(chat).toEqual({ ...chatA, contactId: null })
  })
})

describe('snapshot (FR-CM-05, FR-CM-10)', () => {
  it('builds the snapshot from the contact', () => {
    const { ws, amy } = sample()
    expect(snapshotFromContact(ws, amy)).toEqual({ contactName: 'Amy Chen', company: 'Acme Bank', jobTitle: 'Analyst' })
  })

  it('fills empty fields and only offers to replace different ones', () => {
    const snapshot = { contactName: 'Amy Chen', company: 'Acme Bank', jobTitle: '' }
    expect(snapshotChanges({ contactName: '', company: null, jobTitle: 'Intern' }, snapshot)).toEqual({
      fill: { contactName: 'Amy Chen', company: 'Acme Bank' },
      replace: {},
    })
    expect(snapshotChanges({ contactName: 'Amy', company: ' Acme Bank ', jobTitle: '' }, snapshot)).toEqual({
      fill: {},
      replace: { contactName: 'Amy Chen' },
    })
  })

  it('prefills a new contact from a chat and suggests a similar existing one', () => {
    const { ws, amy, chatB, chatC } = sample()
    expect(contactDefaultsFromChat({ ...chatC, companyId: 'co1' })).toEqual({ name: 'chen amy', companyName: 'Acme', jobTitle: '', companyId: 'co1' })
    expect(contactDefaultsFromChat(chatC)).toEqual({ name: 'chen amy', companyName: 'Acme', jobTitle: '' })
    expect(suggestContactForChat(ws, chatC)?.id).toBe(amy.id)
    expect(suggestContactForChat(ws, chatB)).toBeNull() // already linked
    expect(suggestContactForChat(ws, { ...chatC, contactName: 'Zoe' })).toBeNull()
  })
})

describe('from an inbox item (FR-CM-07)', () => {
  it('puts the text in notes and the URL in LinkedIn or website; no name', () => {
    expect(contactDefaultsFromInbox({ content: 'Met at fair', url: 'https://www.linkedin.com/in/amy' })).toEqual({
      notes: 'Met at fair',
      linkedinUrl: 'https://www.linkedin.com/in/amy',
    })
    expect(contactDefaultsFromInbox({ content: 'Blog', url: 'https://amy.example.com' })).toEqual({ notes: 'Blog', personalWebsite: 'https://amy.example.com' })
    expect(contactDefaultsFromInbox({ content: 'x', url: 'https://notlinkedin.com/a' })).toEqual({ notes: 'x', personalWebsite: 'https://notlinkedin.com/a' })
    expect(contactDefaultsFromInbox({ content: 'Only text', url: null })).toEqual({ notes: 'Only text' })
  })
})

describe('follow-ups (FR-CH-04)', () => {
  let i = 0
  const newId = () => `f${++i}`
  const chat = { followUps: [] }

  it('adds, toggles, moves, and removes, keeping sortOrder 0…n-1', () => {
    let list = addFollowUp(chat, ' Send thank-you note ', newId)
    list = addFollowUp({ followUps: list }, 'Read the report', newId)
    list = addFollowUp({ followUps: list }, 'Apply', newId)
    expect(list.map((x) => [x.text, x.sortOrder, x.done])).toEqual([
      ['Send thank-you note', 0, false],
      ['Read the report', 1, false],
      ['Apply', 2, false],
    ])
    const [first, second, third] = list
    list = toggleFollowUp({ followUps: list }, second.id)
    expect(list.find((x) => x.id === second.id).done).toBe(true)
    list = moveFollowUp({ followUps: list }, third.id, 'up')
    expect(chatFollowUps({ followUps: list }).map((x) => x.id)).toEqual([first.id, third.id, second.id])
    expect(moveFollowUp({ followUps: list }, first.id, 'up')).toBeNull()
    list = removeFollowUp({ followUps: list }, first.id)
    expect(list.map((x) => [x.id, x.sortOrder])).toEqual([
      [third.id, 0],
      [second.id, 1],
    ])
    expect(addFollowUp(chat, '   ', newId)).toBeNull()
  })

  it('makes chats searchable by general notes, takeaways, and follow-ups', () => {
    const chats = [
      { contactName: 'A', selectedQuestions: [], keyTakeaways: ['Learn dbt'], followUps: [{ text: 'Email Sam' }], generalNotes: 'Talked about rotations' },
    ]
    for (const q of ['dbt', 'email sam', 'rotations']) expect(filterChats(chats, { ...DEFAULT_CHAT_QUERY, q }).length, q).toBe(1)
  })
})

describe('roadmap helpers (FR-CH-12)', () => {
  it('groups milestones by goal and finds the actions created from a chat', () => {
    let ws = createEmptyWorkspace()
    let goal, empty, m1, m2, chat, a1
    ;[ws, goal] = add(ws, 'roadmapGoals', { title: 'Get an internship' })
    ;[ws, empty] = add(ws, 'roadmapGoals', { title: 'No milestones' })
    ;[ws, m1] = add(ws, 'roadmapMilestones', { goalId: goal.id, title: 'Resume', sortOrder: 0 })
    ;[ws, m2] = add(ws, 'roadmapMilestones', { goalId: goal.id, title: 'Network', sortOrder: 1 })
    ;[ws, chat] = add(ws, 'coffeeChats', { meetingDate: '2026-12-01' })
    ;[ws, a1] = add(ws, 'roadmapActions', { milestoneId: m2.id, title: 'Email Sam', coffeeChatId: chat.id, sortOrder: 0 })
    ;[ws] = add(ws, 'roadmapActions', { milestoneId: m2.id, title: 'Other', sortOrder: 1 })
    expect(milestoneChoices(ws)).toEqual([
      { group: 'Get an internship', options: [{ value: m1.id, label: 'Resume' }, { value: m2.id, label: 'Network' }] },
    ])
    expect(milestoneChoices(ws).some((g) => g.group === empty.title)).toBe(false)
    expect(ids(chatRoadmapActions(ws, chat.id))).toEqual([a1.id])
    expect(actionPlace(ws, a1)).toEqual({ milestone: m2, goal })
    const cleared = deleteRecord(ws, 'coffeeChats', chat.id).workspace
    expect(cleared.roadmapActions.find((a) => a.id === a1.id).coffeeChatId).toBeNull()
  })
})

describe('Create Contact from a chat: link failure and retry (FR-CM-10, two writes)', () => {
  /** The workspace update, with the next `failures` writes failing like a full storage (nothing applied). */
  function store(initial, failures = 0) {
    let ws = initial
    let left = failures
    const update = (collection, id, changes) => {
      if (left > 0) {
        left -= 1
        return { ok: false, errors: [], message: 'Storage is full.' }
      }
      const result = updateRecord(ws, collection, id, changes)
      if (result.ok) ws = result.workspace
      return result
    }
    const create = (collection, input) => {
      const result = createRecord(ws, collection, input, { now: T, createId })
      if (result.ok) ws = result.workspace
      return result
    }
    return { update, create, get ws() { return ws } }
  }

  it('keeps the contact when the link fails, then links the same contact on retry', () => {
    const { ws, chatC } = sample()
    const s = store(ws, 1)
    const created = s.create('contacts', contactDefaultsFromChat(chatC))
    expect(created.ok).toBe(true)
    const count = s.ws.contacts.length

    const first = linkChatToContact(s.update, chatC.id, created.record.id)
    expect(first).toEqual({ status: 'failed', message: 'Storage is full.' })
    let chat = s.ws.coffeeChats.find((c) => c.id === chatC.id)
    expect(chat.contactId).toBeNull()
    expect(s.ws.contacts).toHaveLength(count) // the contact is kept
    expect(pendingContactLink(s.ws, chat, created.record.id)?.id).toBe(created.record.id)

    const retry = linkChatToContact(s.update, chatC.id, pendingContactLink(s.ws, chat, created.record.id).id)
    expect(retry).toEqual({ status: 'linked' })
    chat = s.ws.coffeeChats.find((c) => c.id === chatC.id)
    expect(chat.contactId).toBe(created.record.id)
    expect(s.ws.contacts).toHaveLength(count) // no second contact
    expect(chat.contactName).toBe(chatC.contactName) // snapshot kept
    expect(pendingContactLink(s.ws, chat, created.record.id)).toBeNull()
  })

  it('reports a chat deleted meanwhile, and drops a pending contact that no longer exists', () => {
    const { ws, amy, chatC } = sample()
    expect(linkChatToContact(store(ws).update, 'missing', amy.id)).toEqual({ status: 'gone' })
    expect(pendingContactLink(ws, chatC, 'missing')).toBeNull()
    expect(pendingContactLink(ws, chatC, null)).toBeNull()
  })
})

describe('Add to Roadmap twice (FR-CH-12)', () => {
  it('finds actions from the same chat with the same title, ignoring case and spaces', () => {
    let ws = createEmptyWorkspace()
    let goal, ms, chat, other, a1
    ;[ws, goal] = add(ws, 'roadmapGoals', { title: 'G' })
    ;[ws, ms] = add(ws, 'roadmapMilestones', { goalId: goal.id, title: 'M', sortOrder: 0 })
    ;[ws, chat] = add(ws, 'coffeeChats', { meetingDate: '2026-12-01' })
    ;[ws, other] = add(ws, 'coffeeChats', { meetingDate: '2026-12-02' })
    ;[ws, a1] = add(ws, 'roadmapActions', { milestoneId: ms.id, title: 'Email Sam', coffeeChatId: chat.id, sortOrder: 0 })
    ;[ws] = add(ws, 'roadmapActions', { milestoneId: ms.id, title: 'Email Sam', coffeeChatId: other.id, sortOrder: 1 })
    expect(ids(existingActionsForFollowUp(ws, chat.id, '  email sam '))).toEqual([a1.id])
    expect(existingActionsForFollowUp(ws, chat.id, 'Email Sara')).toEqual([])
    expect(existingActionsForFollowUp(ws, chat.id, '')).toEqual([])
  })
})
