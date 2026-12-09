/**
 * V0.2 acceptance flows (04 §5 Flows A–E, §7 integration tests) through the
 * real data layer: storage → store → record operations → selectors.
 * Single features are covered by their own unit tests; these check that the
 * pieces agree with each other after each step and after a reload.
 */
import { describe, expect, it } from 'vitest'
import { parseBackup } from '../data/backup.js'
import { DEFAULT_EVALUATION_WEIGHTS, STORAGE_KEYS } from '../data/schema.js'
import { createRecord } from '../data/workspaceOps.js'
import { buildWorkspaceCalendarItems } from '../selectors/calendar.js'
import { buildExportEntries } from '../selectors/calendarExport.js'
import { getInboxSummary, getUpcomingDeadlines, getUpcomingEvents } from '../selectors/dashboard.js'
import { computePriorityScore, getTopPriorities, weightsOf } from '../selectors/evaluation.js'
import { DEFAULT_INBOX_QUERY, filterInboxItems } from '../selectors/inbox.js'
import { getLinkedExperiences, getLinkedKnowledge } from '../selectors/knowledgeLinks.js'
import { createPersonalWorkspace, ensureDemo, exportPersonal, importPersonal, resetDemo } from '../services/workspaceStore.js'
import { serializeCalendar } from '../utils/ics.js'
import { app, NOW, TODAY } from './dataApp.js'

const ratings = (interest, skillMatch, careerValue, workingConditions, applicationFeasibility) => ({
  interestRating: interest,
  skillMatchRating: skillMatch,
  careerValueRating: careerValue,
  workingConditionsRating: workingConditions,
  applicationFeasibilityRating: applicationFeasibility,
})

function personalApp() {
  const a = app()
  ensureDemo(a.service, { now: NOW })
  createPersonalWorkspace(a.service, { now: NOW })
  a.open('personal')
  return a
}

const kinds = (items) => items.map((item) => item.kind).sort()

describe('Flow A: evaluating opportunities', () => {
  it('scores follow the weights, never change status, and the Dashboard list follows both', () => {
    const a = personalApp()
    const passion = a.create('personal', 'opportunities', {
      company: 'Passion Co',
      position: 'Analyst',
      category: 'internship',
      status: 'preparing',
      ...ratings(5, 2, 3, 3, 3),
    })
    const fit = a.create('personal', 'opportunities', {
      company: 'Fit Co',
      position: 'Analyst',
      category: 'internship',
      status: 'applied',
      ...ratings(2, 5, 3, 3, 3),
    })
    a.create('personal', 'opportunities', { company: 'Unrated', position: 'X', category: 'other' })
    a.create('personal', 'opportunities', {
      company: 'Closed Co',
      position: 'X',
      category: 'other',
      status: 'rejected',
      ...ratings(5, 5, 5, 5, 5),
    })

    // Default weights tie interest and skill match: equal scores.
    expect(weightsOf(a.ws)).toEqual(DEFAULT_EVALUATION_WEIGHTS)
    const top = () => getTopPriorities(a.ws.opportunities, weightsOf(a.ws), 5)
    expect(top().items.map((row) => row.score)).toEqual([65, 65])
    expect(top().notEvaluated).toBe(1) // closed opportunities are never listed

    // Interest matters more → Passion first; skill match at 0% still saves.
    a.setWeights('personal', { interest: 50, skillMatch: 0, careerValue: 20, workingConditions: 15, applicationFeasibility: 15 })
    const reloaded = a.reload()
    reloaded.open('personal')
    const weights = weightsOf(reloaded.ws)
    expect(weights.skillMatch).toBe(0)
    expect(getTopPriorities(reloaded.ws.opportunities, weights, 5).items.map((row) => row.opportunity.company)).toEqual([
      'Passion Co',
      'Fit Co',
    ])
    expect(computePriorityScore(reloaded.ws.opportunities.find((o) => o.id === passion.id), weights)).toBe(80)
    expect(computePriorityScore(reloaded.ws.opportunities.find((o) => o.id === fit.id), weights)).toBe(50)

    // Status changes remove an opportunity from the list; the score never touched status.
    expect(reloaded.ws.opportunities.find((o) => o.id === fit.id).status).toBe('applied')
    reloaded.update('personal', 'opportunities', fit.id, { status: 'withdrawn' })
    expect(getTopPriorities(reloaded.ws.opportunities, weights, 5).items.map((row) => row.opportunity.company)).toEqual([
      'Passion Co',
    ])
  })
})

describe('Flow B: linking knowledge to experience', () => {
  it('both ends agree, survive export/import, and deletes clean up without touching updatedAt', () => {
    const a = personalApp()
    const project = a.create('personal', 'projects', { name: 'Churn analysis' })
    const internship = a.create('personal', 'internships', { company: 'Acme', position: 'Intern' })
    const note = a.create('personal', 'knowledgeItems', { title: 'Cohort analysis', category: 'skill_note' })
    a.update('personal', 'knowledgeItems', note.id, { relatedProjectIds: [project.id], relatedInternshipIds: [internship.id] })

    const linkedNote = a.ws.knowledgeItems.find((k) => k.id === note.id)
    expect(getLinkedExperiences(a.ws, linkedNote).map((row) => row.record.id).sort()).toEqual([internship.id, project.id].sort())
    expect(getLinkedKnowledge(a.ws, 'projects', project.id).map((k) => k.id)).toEqual([note.id])
    expect(getLinkedKnowledge(a.ws, 'internships', internship.id).map((k) => k.id)).toEqual([note.id])
    // Linking changes only the knowledge item; the experience records are untouched.
    expect(a.ws.projects.find((p) => p.id === project.id)).toEqual(project)

    // Export → import in a fresh browser keeps the links.
    const other = app()
    expect(importPersonal(other.service, parseBackup(exportPersonal(a.service, { now: NOW }).text).workspace, { now: NOW }).ok).toBe(
      true,
    )
    other.open('personal')
    expect(getLinkedKnowledge(other.ws, 'projects', project.id).map((k) => k.id)).toEqual([note.id])

    // Deleting the project removes only that link (D7: updatedAt unchanged).
    const before = a.ws.knowledgeItems.find((k) => k.id === note.id)
    a.remove('personal', 'projects', project.id)
    const after = a.ws.knowledgeItems.find((k) => k.id === note.id)
    expect(after.relatedProjectIds).toEqual([])
    expect(after.relatedInternshipIds).toEqual([internship.id])
    expect(after.updatedAt).toBe(before.updatedAt)
  })
})

describe('Flow C: enterprise events on the calendar', () => {
  it('appear once with their registration deadline and follow every change', () => {
    const a = personalApp()
    const fair = a.create('personal', 'enterpriseEvents', {
      title: 'Spring career fair',
      type: 'career_fair',
      startDate: '2026-12-15',
      registrationDeadline: '2026-12-12',
    })
    const items = () => buildWorkspaceCalendarItems(a.ws)
    expect(kinds(items())).toEqual(['enterprise', 'registration'])
    expect(a.ws.calendarEvents).toEqual([]) // never copied into calendar events
    expect(getUpcomingEvents(a.ws, TODAY).map((item) => item.title)).toEqual(['Spring career fair'])
    expect(getUpcomingDeadlines(a.ws, TODAY).map((row) => row.source)).toEqual(['registration'])

    a.update('personal', 'enterpriseEvents', fair.id, { startDate: '2026-12-20', endDate: '2026-12-21' })
    const moved = items().find((item) => item.kind === 'enterprise')
    expect([moved.startDate, moved.endDate]).toEqual(['2026-12-20', '2026-12-21'])

    a.update('personal', 'enterpriseEvents', fair.id, { status: 'cancelled' })
    expect(kinds(items())).toEqual(['enterprise']) // no registration deadline once cancelled
    expect(getUpcomingEvents(a.ws, TODAY)).toEqual([])

    a.remove('personal', 'enterpriseEvents', fair.id)
    expect(items()).toEqual([])
  })

  it('rejects unsafe links and an end date before the start date', () => {
    const a = personalApp()
    const base = { title: 'Briefing', type: 'company_briefing', startDate: '2026-12-15' }
    const unsafe = createRecord(a.ws, 'enterpriseEvents', { ...base, sourceUrl: 'javascript:alert(1)' }, { now: NOW })
    expect(unsafe.errors.map((e) => e.field)).toContain('sourceUrl')
    const backwards = createRecord(a.ws, 'enterpriseEvents', { ...base, endDate: '2026-12-14' }, { now: NOW })
    expect(backwards.errors.map((e) => e.field)).toContain('endDate')
  })
})

describe('Flow D: calendar export', () => {
  it('collects every source once, dedupes deadlines, and leaves out cancelled items by default', () => {
    const a = personalApp()
    const deduped = a.create('personal', 'opportunities', {
      company: 'Acme',
      position: 'Analyst',
      category: 'full_time',
      deadline: '2026-12-10',
    })
    a.create('personal', 'calendarEvents', {
      title: 'Acme application due',
      type: 'deadline',
      startDate: '2026-12-10',
      relatedOpportunityId: deduped.id,
    })
    a.create('personal', 'opportunities', { company: 'Beta', position: 'Intern', category: 'internship', deadline: '2026-12-11' })
    a.create('personal', 'enterpriseEvents', {
      title: 'Beta briefing',
      type: 'company_briefing',
      startDate: '2026-12-16',
      allDay: false,
      startTime: '19:00',
      endTime: '20:30',
      registrationDeadline: '2026-12-14',
    })
    a.create('personal', 'calendarEvents', { title: 'Cancelled call', type: 'interview', startDate: '2026-12-12', status: 'cancelled' })
    a.create('personal', 'calendarEvents', { title: 'Outside range', type: 'task', startDate: '2027-01-20' })

    const range = { from: '2026-12-01', to: '2026-12-31' }
    const entries = buildExportEntries(a.ws, range)
    expect(entries.map((entry) => entry.source).sort()).toEqual(['deadlines', 'enterprise', 'events', 'registrations'])
    expect(buildExportEntries(a.ws, { ...range, includeCancelled: true })).toHaveLength(5)

    const ics = serializeCalendar(entries, { now: NOW })
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4)
    expect(ics).toContain('DTSTART:20261216T190000')
    expect(ics.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true)
  })
})

describe('Flow E: Career Inbox', () => {
  it('archived items leave the inbox and the Dashboard count, and come back when restored', () => {
    const a = personalApp()
    const idea = a.create('personal', 'inboxItems', { content: 'Ask alumni about consulting', type: 'idea' })
    a.create('personal', 'inboxItems', { content: 'Read the fintech report', url: 'https://example.com/report' })
    expect(getInboxSummary(a.ws.inboxItems).openCount).toBe(2)

    a.update('personal', 'inboxItems', idea.id, { archivedAt: NOW.toISOString() })
    expect(filterInboxItems(a.ws.inboxItems, DEFAULT_INBOX_QUERY).map((item) => item.content)).toEqual(['Read the fintech report'])
    expect(filterInboxItems(a.ws.inboxItems, { ...DEFAULT_INBOX_QUERY, view: 'archived' }).map((item) => item.id)).toEqual([idea.id])
    expect(getInboxSummary(a.ws.inboxItems).openCount).toBe(1)

    a.update('personal', 'inboxItems', idea.id, { archivedAt: null })
    expect(getInboxSummary(a.ws.inboxItems).openCount).toBe(2)
    a.remove('personal', 'inboxItems', idea.id)
    expect(a.ws.inboxItems).toHaveLength(1)
  })
})

describe('Personal / Demo isolation (V0.2 data)', () => {
  it('weights, enterprise events and inbox items stay in their workspace; Demo reset keeps Personal', () => {
    const a = personalApp()
    a.setWeights('personal', { interest: 40, skillMatch: 30, careerValue: 10, workingConditions: 10, applicationFeasibility: 10 })
    a.create('personal', 'enterpriseEvents', { title: 'My fair', type: 'career_fair', startDate: '2026-12-15' })
    a.create('personal', 'inboxItems', { content: 'My idea' })
    const personalBytes = a.storage.getItem(STORAGE_KEYS.personal)

    a.open('demo')
    expect(weightsOf(a.ws)).toEqual(DEFAULT_EVALUATION_WEIGHTS)
    expect(a.ws.enterpriseEvents.some((e) => e.title === 'My fair')).toBe(false)
    expect(a.ws.inboxItems.some((i) => i.content === 'My idea')).toBe(false)

    a.setWeights('demo', { interest: 20, skillMatch: 20, careerValue: 20, workingConditions: 20, applicationFeasibility: 20 })
    a.create('demo', 'inboxItems', { content: 'Demo only' })
    resetDemo(a.service, { now: NOW })
    expect(a.storage.getItem(STORAGE_KEYS.personal)).toBe(personalBytes)
    const demo = a.open('demo').workspace
    expect(weightsOf(demo)).toEqual(DEFAULT_EVALUATION_WEIGHTS)
    expect(demo.inboxItems.some((i) => i.content === 'Demo only')).toBe(false)
  })
})
