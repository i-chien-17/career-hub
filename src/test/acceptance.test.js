/**
 * V0.1 acceptance flows (01_PRD §9) through the real data layer:
 * storage service → workspace store → record operations → selectors.
 * Each "reload" creates a new storage service on the same storage,
 * like refreshing the page.
 */
import { describe, expect, it } from 'vitest'
import { parseBackup } from '../data/backup.js'
import { COLLECTIONS, STORAGE_KEYS } from '../data/schema.js'
import { createRecord, deleteRecord, stampWorkspace, updateRecord } from '../data/workspaceOps.js'
import { deriveDeadlineItems, placeItemsByDay, toCalendarItems } from '../selectors/calendar.js'
import { getDashboardMetrics, getOverdueOpportunities, getUpcomingDeadlines } from '../selectors/dashboard.js'
import { createStorageService } from '../services/storageService.js'
import {
  createPersonalWorkspace,
  ensureDemo,
  exportPersonal,
  importPersonal,
  openWorkspace,
  resetDemo,
  resetWorkspace,
} from '../services/workspaceStore.js'
import { createMemoryStorage } from './memoryStorage.js'

const TODAY = '2026-12-08'
const NOW = new Date(2026, 11, 8, 10, 0)
let seq = 0
const createId = () => `id-${++seq}`

function app(storage = createMemoryStorage()) {
  const service = createStorageService({ storage, eventTarget: null })
  let workspace = null
  const api = {
    storage,
    service,
    open(kind) {
      const state = openWorkspace(service, kind, { now: NOW })
      workspace = state.workspace
      return state
    },
    get ws() {
      return workspace
    },
    // Same order as WorkspaceProvider: compute → stamp → write → then use.
    commit(next, kind) {
      const stamped = stampWorkspace(next, NOW)
      expect(service.writeWorkspace(kind, stamped).ok).toBe(true)
      workspace = stamped
    },
    create(kind, collection, input) {
      const result = createRecord(workspace, collection, input, { now: NOW, createId })
      expect(result.errors ?? []).toEqual([])
      api.commit(result.workspace, kind)
      return result.record
    },
    update(kind, collection, id, changes) {
      const result = updateRecord(workspace, collection, id, changes, { now: new Date(2026, 11, 8, 11, 0) })
      expect(result.ok).toBe(true)
      if (result.changed) api.commit(result.workspace, kind)
      return result.record
    },
    remove(kind, collection, id) {
      const result = deleteRecord(workspace, collection, id)
      expect(result.ok).toBe(true)
      api.commit(result.workspace, kind)
      return result
    },
    reload() {
      return app(storage)
    },
  }
  return api
}

describe('PRD §9 acceptance (data layer)', () => {
  it('CRUD for every collection persists across a reload', () => {
    const a = app()
    createPersonalWorkspace(a.service, { now: NOW })
    a.open('personal')
    const inputs = {
      resumeVersions: { name: 'Resume v1' },
      opportunities: { company: 'Company A', position: 'Data Intern', category: 'internship' },
      knowledgeItems: { title: 'SQL notes', category: 'skill_note' },
      internships: { company: 'B', position: 'Intern', startDate: '2026-06-01', endDate: '2026-08-31' },
      projects: { name: 'Dashboard project' },
      reviews: { type: 'work', company: 'B', date: '2026-09-01' },
      profileItems: { type: 'github', title: 'Code', url: 'https://example.com/me' },
      calendarEvents: { title: 'Career fair', type: 'career_event', startDate: '2026-12-20' },
      enterpriseEvents: { title: 'Company briefing', type: 'company_briefing', startDate: '2026-12-22' },
      inboxItems: { content: 'Ask a senior about analyst interviews' },
    }
    const created = Object.fromEntries(Object.entries(inputs).map(([c, input]) => [c, a.create('personal', c, input)]))

    const b = a.reload()
    b.open('personal')
    for (const collection of COLLECTIONS) {
      expect(b.ws[collection]).toEqual([created[collection]])
    }

    b.update('personal', 'opportunities', created.opportunities.id, { status: 'applied', appliedDate: '2026-12-08' })
    b.remove('personal', 'projects', created.projects.id)

    const c = b.reload()
    c.open('personal')
    expect(c.ws.opportunities[0]).toMatchObject({ status: 'applied', appliedDate: '2026-12-08' })
    expect(c.ws.projects).toEqual([])
  })

  it('Personal and Demo are isolated; Demo reset does not touch Personal', () => {
    const a = app()
    createPersonalWorkspace(a.service, { now: NOW })
    a.open('personal')
    a.create('personal', 'opportunities', { company: 'Mine', position: 'Analyst', category: 'full_time' })
    const personalBytes = a.storage.getItem(STORAGE_KEYS.personal)

    a.open('demo')
    a.create('demo', 'opportunities', { company: 'Demo edit', position: 'X', category: 'other' })
    resetDemo(a.service, { now: NOW })
    expect(a.storage.getItem(STORAGE_KEYS.personal)).toBe(personalBytes)
    expect(a.open('demo').workspace.opportunities.some((o) => o.company === 'Demo edit')).toBe(false)
  })

  it('export → import round-trips; invalid JSON cannot damage existing records', () => {
    const a = app()
    ensureDemo(a.service, { now: NOW })
    createPersonalWorkspace(a.service, { now: NOW })
    a.open('personal')
    a.create('personal', 'knowledgeItems', { title: 'Keep me', category: 'article' })
    const exported = exportPersonal(a.service, { now: NOW })
    expect(exported.ok).toBe(true)

    const before = a.storage.snapshot()
    for (const bad of ['{not json', '{"schemaVersion": 99}', JSON.stringify({ schemaVersion: 1 })]) {
      expect(parseBackup(bad).ok).toBe(false) // rejected before any write
    }
    expect(a.storage.snapshot()).toEqual(before)

    // Restore into a fresh browser.
    const other = app()
    const parsed = parseBackup(exported.text)
    expect(importPersonal(other.service, parsed.workspace, { now: NOW })).toEqual({ ok: true })
    expect(other.open('personal').workspace).toEqual(a.open('personal').workspace)
  })

  it('Dashboard values reflect current source records', () => {
    const a = app()
    createPersonalWorkspace(a.service, { now: NOW })
    a.open('personal')
    const o = a.create('personal', 'opportunities', { company: 'A', position: 'Intern', category: 'internship', status: 'applied', deadline: '2026-12-10' })
    expect(getDashboardMetrics(a.ws, TODAY)).toMatchObject({ savedOpportunities: 1, activeApplications: 1, upcomingDeadlines: 1 })
    a.update('personal', 'opportunities', o.id, { status: 'rejected' })
    expect(getDashboardMetrics(a.ws, TODAY)).toMatchObject({ savedOpportunities: 1, activeApplications: 0, upcomingDeadlines: 0 })
  })

  it('deadlines appear once on calendar and dashboard; overdue open opportunities are listed', () => {
    const a = app()
    createPersonalWorkspace(a.service, { now: NOW })
    a.open('personal')
    const o = a.create('personal', 'opportunities', { company: 'A', position: 'Intern', category: 'internship', deadline: '2026-12-12' })
    a.create('personal', 'calendarEvents', { title: 'A deadline', type: 'deadline', startDate: '2026-12-12', relatedOpportunityId: o.id })
    const late = a.create('personal', 'opportunities', { company: 'Late', position: 'X', category: 'other', deadline: '2026-12-07' })

    const items = toCalendarItems(a.ws.calendarEvents, deriveDeadlineItems(a.ws.opportunities, a.ws.calendarEvents))
    expect(placeItemsByDay(items, '2026-12-12', '2026-12-12').get('2026-12-12')).toHaveLength(1)
    expect(getUpcomingDeadlines(a.ws, TODAY).filter((i) => i.opportunityId === o.id)).toHaveLength(1)
    expect(getOverdueOpportunities(a.ws.opportunities, TODAY).map((x) => x.id)).toEqual([late.id])
  })

  it('corrupted stored data is untouched until a confirmed reset', () => {
    const storage = createMemoryStorage({ [STORAGE_KEYS.personal]: '{"schemaVersion":1,"opportunities":' })
    const a = app(storage)
    expect(a.open('personal').status).toBe('error')
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe('{"schemaVersion":1,"opportunities":')
    resetWorkspace(a.service, 'personal', { now: NOW })
    expect(a.open('personal').status).toBe('ready')
  })

  it('deleting a referenced record clears references and keeps the other records', () => {
    const a = app()
    createPersonalWorkspace(a.service, { now: NOW })
    a.open('personal')
    const resume = a.create('personal', 'resumeVersions', { name: 'v1' })
    const o = a.create('personal', 'opportunities', { company: 'A', position: 'I', category: 'other', resumeVersionId: resume.id })
    const review = a.create('personal', 'reviews', { type: 'interview', company: 'A', date: '2026-12-01', opportunityId: o.id })
    const event = a.create('personal', 'calendarEvents', { title: 'Call', type: 'interview', startDate: '2026-12-15', relatedOpportunityId: o.id })

    a.remove('personal', 'resumeVersions', resume.id)
    expect(a.ws.opportunities[0]).toMatchObject({ id: o.id, resumeVersionId: null, updatedAt: o.updatedAt })

    a.remove('personal', 'opportunities', o.id)
    const b = a.reload()
    b.open('personal')
    expect(b.ws.reviews).toEqual([{ ...review, opportunityId: null }])
    expect(b.ws.calendarEvents).toEqual([{ ...event, relatedOpportunityId: null }])
  })
})
