/**
 * V0.1 → V0.2 upgrade through the real storage flows (04 §4.3, 05 §3.7, D14):
 * stored Personal data is migrated (never rebuilt) and untouched until the
 * next save; stored V0.1 Demo data is replaced by fresh sample data; V0.1
 * backups import; V0.2 exports round-trip with settings and new collections.
 */
import { describe, expect, it } from 'vitest'
import { parseBackup, serializeWorkspace } from '../data/backup.js'
import { buildDemoWorkspace } from '../data/demoData.js'
import { STORAGE_KEYS } from '../data/schema.js'
import { createRecord, stampWorkspace, updateEvaluationWeights } from '../data/workspaceOps.js'
import { createStorageService } from '../services/storageService.js'
import { exportPersonal, importPersonal, openWorkspace } from '../services/workspaceStore.js'
import { createMemoryStorage } from './memoryStorage.js'
import { toV1Workspace } from './v1Fixture.js'

const OLD = new Date(2026, 10, 1, 9, 0)
const NOW = new Date(2026, 11, 9, 9, 0)

function setup(initial) {
  const storage = createMemoryStorage(initial)
  return { storage, service: createStorageService({ storage, eventTarget: null }) }
}

/** A V0.1 Personal workspace as stored by the V0.1 app. */
function storedV1Personal() {
  const workspace = toV1Workspace(buildDemoWorkspace({ now: OLD }))
  for (const record of workspace.opportunities) record.company = `Mine — ${record.company}`
  return JSON.stringify(workspace)
}

describe('Personal V0.1 data', () => {
  it('opens migrated, keeps every record, and is not written until the user saves', () => {
    const raw = storedV1Personal()
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: raw })

    const opened = openWorkspace(service, 'personal', { now: NOW })
    expect(opened.status).toBe('ready')
    expect(opened.workspace.schemaVersion).toBe(2)
    expect(opened.workspace.opportunities.every((o) => o.company.startsWith('Mine — '))).toBe(true)
    expect(opened.workspace.opportunities.map((o) => o.id)).toEqual(JSON.parse(raw).opportunities.map((o) => o.id))
    expect(opened.workspace.enterpriseEvents).toEqual([])
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(raw) // read-only so far

    const created = createRecord(opened.workspace, 'inboxItems', { content: 'First V0.2 note' }, { now: NOW })
    service.writeWorkspace('personal', stampWorkspace(created.workspace, NOW))
    const stored = JSON.parse(storage.getItem(STORAGE_KEYS.personal))
    expect(stored.schemaVersion).toBe(2)
    expect(stored.inboxItems).toHaveLength(1)
    expect(stored.opportunities.map((o) => o.updatedAt)).toEqual(JSON.parse(raw).opportunities.map((o) => o.updatedAt))
  })

  it('Personal is never replaced by sample data', () => {
    const { service } = setup({ [STORAGE_KEYS.personal]: storedV1Personal() })
    const opened = openWorkspace(service, 'personal', { now: NOW })
    expect(opened.workspace.inboxItems).toEqual([])
    expect(opened.workspace.opportunities.every((o) => o.evaluatedAt === null)).toBe(true)
  })
})

describe('Demo V0.1 data (D14)', () => {
  it('is replaced by fresh V0.2 sample data on open; Personal is untouched', () => {
    const personal = storedV1Personal()
    const demo = JSON.stringify(toV1Workspace(buildDemoWorkspace({ now: OLD })))
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: personal, [STORAGE_KEYS.demo]: demo })

    const opened = openWorkspace(service, 'demo', { now: NOW })
    expect(opened.status).toBe('ready')
    expect(opened.workspace.enterpriseEvents.length).toBeGreaterThan(0)
    expect(opened.workspace.inboxItems.length).toBeGreaterThan(0)
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.demo)).schemaVersion).toBe(2)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(personal)
  })

  it('current Demo data (including user edits) is kept', () => {
    const { storage, service } = setup()
    openWorkspace(service, 'demo', { now: NOW })
    const stored = JSON.parse(storage.getItem(STORAGE_KEYS.demo))
    const edited = createRecord(stored, 'inboxItems', { content: 'Demo edit' }, { now: NOW }).workspace
    service.writeWorkspace('demo', edited)
    const reopened = openWorkspace(service, 'demo', { now: NOW })
    expect(reopened.workspace.inboxItems.some((i) => i.content === 'Demo edit')).toBe(true)
  })
})

describe('backups', () => {
  it('a V0.1 backup imports into V0.2 with defaults', () => {
    const v1Backup = JSON.stringify(toV1Workspace(buildDemoWorkspace({ now: OLD })), null, 2)
    const parsed = parseBackup(v1Backup)
    expect(parsed.ok).toBe(true)
    expect(parsed.summary.schemaVersion).toBe(2)
    expect(parsed.summary.counts).toMatchObject({ enterpriseEvents: 0, inboxItems: 0 })
    expect(parsed.workspace.settings.opportunityEvaluationWeights.interest).toBe(25)
  })

  it('a V0.2 export round-trips settings, evaluations, links, events, and inbox items', () => {
    const { service } = setup()
    const demo = buildDemoWorkspace({ now: NOW })
    const custom = updateEvaluationWeights(demo, { interest: 40, skillMatch: 30, careerValue: 30, workingConditions: 0, applicationFeasibility: 0 })
    expect(importPersonal(service, custom.workspace, { now: NOW }).ok).toBe(true)

    const exported = exportPersonal(service, { now: NOW })
    const reparsed = parseBackup(exported.text)
    expect(reparsed.ok).toBe(true)
    expect(reparsed.workspace).toEqual(JSON.parse(serializeWorkspace(custom.workspace)))
    expect(reparsed.workspace.settings.opportunityEvaluationWeights.workingConditions).toBe(0)
  })

  it('an import with invalid weights is rejected and changes nothing', () => {
    const personal = storedV1Personal()
    const { storage } = setup({ [STORAGE_KEYS.personal]: personal })
    const bad = { ...buildDemoWorkspace({ now: NOW }), settings: { opportunityEvaluationWeights: { interest: 101 } } }
    const parsed = parseBackup(JSON.stringify(bad))
    expect(parsed.ok).toBe(false)
    expect(parsed.errors.join(' ')).toMatch(/settings/)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(personal)
  })
})
