import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { validateWorkspace } from '../data/validators.js'
import { createRecord, deleteRecord, updateRecord } from '../data/workspaceOps.js'
import {
  experienceHref,
  experienceKey,
  experienceLabel,
  getLinkedExperiences,
  getLinkedKnowledge,
  linkFieldFor,
  linkableExperienceOptions,
  linkableKnowledgeOptions,
  parseExperienceKey,
  withLink,
} from './knowledgeLinks.js'

const T0 = new Date('2026-01-01T00:00:00.000Z')
const T1 = new Date('2026-02-01T00:00:00.000Z')

function add(workspace, collection, input) {
  const result = createRecord(workspace, collection, input, { now: T0 })
  expect(result.ok).toBe(true)
  return [result.workspace, result.record]
}

function setup() {
  let ws = createEmptyWorkspace()
  let older, newer, project, article, other
  ;[ws, older] = add(ws, 'internships', { company: 'Acme', position: 'Intern', startDate: '2025-01-01', endDate: '2025-03-01' })
  ;[ws, newer] = add(ws, 'internships', { company: 'Brightline', position: 'Analyst', startDate: '2026-01-01' })
  ;[ws, project] = add(ws, 'projects', { name: 'Dashboard' })
  ;[ws, article] = add(ws, 'knowledgeItems', { title: 'SQL basics', category: 'skill_note' })
  ;[ws, other] = add(ws, 'knowledgeItems', { title: 'a/b testing', category: 'skill_note' })
  return { ws, older, newer, project, article, other }
}

/** Same change the UI makes when linking from either side. */
function link(ws, item, collection, id, linked = true, now = T1) {
  const field = linkFieldFor(collection)
  const current = ws.knowledgeItems.find((k) => k.id === item.id)
  const result = updateRecord(ws, 'knowledgeItems', item.id, { [field]: withLink(current[field], id, linked) }, { now })
  expect(result.ok).toBe(true)
  return result.workspace
}

describe('withLink', () => {
  it('adds once and removes', () => {
    expect(withLink([], 'a', true)).toEqual(['a'])
    const list = ['a']
    expect(withLink(list, 'a', true)).toBe(list)
    expect(withLink(['a', 'b'], 'a', false)).toEqual(['b'])
    expect(withLink(list, 'z', false)).toBe(list)
    expect(withLink(undefined, 'a', true)).toEqual(['a'])
  })
})

describe('labels and links', () => {
  it('formats internship and project labels and hrefs', () => {
    expect(experienceLabel('internships', { company: 'Acme', position: 'Intern' })).toBe('Acme · Intern')
    expect(experienceLabel('projects', { name: 'Dashboard' })).toBe('Dashboard')
    expect(experienceHref('internships', 'x')).toBe('/experience?internship=x')
    expect(experienceHref('projects', 'y')).toBe('/experience?tab=projects&project=y')
    expect(() => linkFieldFor('reviews')).toThrow()
    expect(parseExperienceKey(experienceKey('projects', 'a:b'))).toEqual({ collection: 'projects', id: 'a:b' })
  })
})

describe('knowledge–experience links', () => {
  it('shows the same link from both sides', () => {
    const { ws: base, older, newer, project, article } = setup()
    let ws = link(base, article, 'internships', older.id)
    ws = link(ws, article, 'internships', newer.id)
    ws = link(ws, article, 'projects', project.id)
    const item = ws.knowledgeItems.find((k) => k.id === article.id)

    // Internships first (most recent first), then projects.
    expect(getLinkedExperiences(ws, item).map((e) => e.record.id)).toEqual([newer.id, older.id, project.id])
    expect(getLinkedKnowledge(ws, 'internships', older.id).map((k) => k.id)).toEqual([article.id])
    expect(getLinkedKnowledge(ws, 'projects', project.id).map((k) => k.id)).toEqual([article.id])
  })

  it('updates only the article: its updatedAt changes, the experience is untouched', () => {
    const { ws: base, older, article } = setup()
    const ws = link(base, article, 'internships', older.id)
    const item = ws.knowledgeItems.find((k) => k.id === article.id)
    expect(item.updatedAt).toBe(T1.toISOString())
    expect(item.title).toBe(article.title)
    expect(ws.internships.find((i) => i.id === older.id)).toBe(older)

    const removed = link(ws, item, 'internships', older.id, false, new Date('2026-03-01T00:00:00.000Z'))
    expect(getLinkedKnowledge(removed, 'internships', older.id)).toEqual([])
    expect(removed.knowledgeItems.find((k) => k.id === article.id).relatedInternshipIds).toEqual([])
  })

  it('lists only linkable options, sorted', () => {
    const { ws: base, older, newer, project, article, other } = setup()
    const ws = link(base, article, 'internships', older.id)
    const item = ws.knowledgeItems.find((k) => k.id === article.id)

    expect(linkableExperienceOptions(ws, item)).toEqual([
      { collection: 'internships', group: 'Internships', options: [{ value: `internships:${newer.id}`, label: 'Brightline · Analyst' }] },
      { collection: 'projects', group: 'Projects', options: [{ value: `projects:${project.id}`, label: 'Dashboard' }] },
    ])
    // Case-insensitive title order; already linked article excluded.
    expect(linkableKnowledgeOptions(ws, 'internships', newer.id).map((o) => o.value)).toEqual([other.id, article.id])
    expect(linkableKnowledgeOptions(ws, 'internships', older.id).map((o) => o.value)).toEqual([other.id])
  })

  it('omits empty option groups', () => {
    const { ws: base, older, newer, article } = setup()
    let ws = link(base, article, 'internships', older.id)
    ws = link(ws, article, 'internships', newer.id)
    const item = ws.knowledgeItems.find((k) => k.id === article.id)
    expect(linkableExperienceOptions(ws, item).map((g) => g.collection)).toEqual(['projects'])
  })

  it('deleting an experience removes the link without touching the article updatedAt', () => {
    const { ws: base, older, project, article } = setup()
    let ws = link(base, article, 'internships', older.id)
    ws = link(ws, article, 'projects', project.id)
    const before = ws.knowledgeItems.find((k) => k.id === article.id)

    const result = deleteRecord(ws, 'internships', older.id)
    expect(result.ok).toBe(true)
    expect(result.cleared).toEqual([{ collection: 'knowledgeItems', field: 'relatedInternshipIds', count: 1 }])
    const after = result.workspace.knowledgeItems.find((k) => k.id === article.id)
    expect(after.relatedInternshipIds).toEqual([])
    expect(after.relatedProjectIds).toEqual([project.id])
    expect(after.updatedAt).toBe(before.updatedAt)
    expect(validateWorkspace(JSON.parse(JSON.stringify(result.workspace))).ok).toBe(true)
  })

  it('deleting an article keeps the experience', () => {
    const { ws: base, older, article } = setup()
    const ws = link(base, article, 'internships', older.id)
    const result = deleteRecord(ws, 'knowledgeItems', article.id)
    expect(result.workspace.internships.find((i) => i.id === older.id)).toBe(older)
    expect(getLinkedKnowledge(result.workspace, 'internships', older.id)).toEqual([])
  })

  it('keeps links through export and import', () => {
    const { ws: base, older, project, article } = setup()
    let ws = link(base, article, 'internships', older.id)
    ws = link(ws, article, 'projects', project.id)
    const imported = validateWorkspace(JSON.parse(JSON.stringify(ws)))
    expect(imported.ok).toBe(true)
    const item = imported.workspace.knowledgeItems.find((k) => k.id === article.id)
    expect(getLinkedExperiences(imported.workspace, item).map((e) => e.record.id)).toEqual([older.id, project.id])
  })
})
