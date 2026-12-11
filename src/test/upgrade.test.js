/**
 * V0.1 → current upgrade through the real storage flows (04 §4.3, 05 §3.7, D14):
 * stored Personal data is migrated (never rebuilt) and untouched until the
 * next save; stored V0.1 Demo data is replaced by fresh sample data; V0.1
 * backups import; V0.2 exports round-trip with settings and new collections.
 */
import { describe, expect, it } from 'vitest'
import { parseBackup, serializeWorkspace } from '../data/backup.js'
import { buildDemoWorkspace } from '../data/demoData.js'
import { SCHEMA_VERSION, STORAGE_KEYS } from '../data/schema.js'
import { createRecord, stampWorkspace, updateEvaluationWeights } from '../data/workspaceOps.js'
import { createStorageService } from '../services/storageService.js'
import { exportPersonal, importPersonal, openWorkspace } from '../services/workspaceStore.js'
import { createMemoryStorage } from './memoryStorage.js'
import { toV1Workspace, toV2Workspace, toV3Workspace, V4_COLLECTIONS, v4FieldsNotDefault, withoutV4Fields } from './v1Fixture.js'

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
    expect(opened.workspace.schemaVersion).toBe(SCHEMA_VERSION)
    expect(opened.workspace.opportunities.every((o) => o.company.startsWith('Mine — '))).toBe(true)
    expect(opened.workspace.opportunities.map((o) => o.id)).toEqual(JSON.parse(raw).opportunities.map((o) => o.id))
    expect(opened.workspace.enterpriseEvents).toEqual([])
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(raw) // read-only so far

    const created = createRecord(opened.workspace, 'inboxItems', { content: 'First V0.2 note' }, { now: NOW })
    service.writeWorkspace('personal', stampWorkspace(created.workspace, NOW))
    const stored = JSON.parse(storage.getItem(STORAGE_KEYS.personal))
    expect(stored.schemaVersion).toBe(SCHEMA_VERSION)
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

describe('Personal V0.2 data (V0.3, 07 §5)', () => {
  /** A V0.2 Personal workspace as stored by the V0.2 app. */
  const storedV2Personal = () => JSON.stringify({ ...toV2Workspace(buildDemoWorkspace({ now: OLD })), lastUpdatedAt: OLD.toISOString() })

  it('opens migrated to schema 3, keeps every record, and is not written until the user saves', () => {
    const raw = storedV2Personal()
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: raw })
    const before = JSON.parse(raw)

    const opened = openWorkspace(service, 'personal', { now: NOW })
    expect(opened.status).toBe('ready')
    expect(opened.workspace.schemaVersion).toBe(SCHEMA_VERSION)
    expect(opened.workspace.roadmapGoals).toEqual([])
    expect(opened.workspace.coffeeChats).toEqual([])
    expect(opened.workspace.settings.favoriteBuiltinQuestionKeys).toEqual([])
    expect(opened.workspace.inboxItems).toEqual(before.inboxItems)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(raw) // read-only so far

    const created = createRecord(opened.workspace, 'roadmapGoals', { title: 'First V0.3 goal' }, { now: NOW })
    service.writeWorkspace('personal', stampWorkspace(created.workspace, NOW))
    const stored = JSON.parse(storage.getItem(STORAGE_KEYS.personal))
    expect(stored.schemaVersion).toBe(SCHEMA_VERSION)
    expect(stored.roadmapGoals).toHaveLength(1)
    for (const collection of Object.keys(before).filter((key) => Array.isArray(before[key]))) {
      // Exactly the stored records, plus the V0.4 fields at their defaults (nothing else added).
      expect(withoutV4Fields(collection, stored[collection]), collection).toEqual(before[collection])
      expect(v4FieldsNotDefault(collection, stored[collection]), collection).toEqual([])
    }
    expect(stored.settings.opportunityEvaluationWeights).toEqual(before.settings.opportunityEvaluationWeights)
  })

  it('stored V0.2 Demo data is replaced by fresh V0.3 sample data; Personal is untouched', () => {
    const personal = storedV2Personal()
    const demo = JSON.stringify(toV2Workspace(buildDemoWorkspace({ now: OLD })))
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: personal, [STORAGE_KEYS.demo]: demo })
    const opened = openWorkspace(service, 'demo', { now: NOW })
    expect(opened.workspace.roadmapGoals.length).toBeGreaterThan(0)
    expect(opened.workspace.coffeeChats.length).toBeGreaterThan(0)
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.demo)).schemaVersion).toBe(SCHEMA_VERSION)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(personal)
  })
})

describe('Demo V0.1 data (D14)', () => {
  it('is replaced by fresh sample data on open; Personal is untouched', () => {
    const personal = storedV1Personal()
    const demo = JSON.stringify(toV1Workspace(buildDemoWorkspace({ now: OLD })))
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: personal, [STORAGE_KEYS.demo]: demo })

    const opened = openWorkspace(service, 'demo', { now: NOW })
    expect(opened.status).toBe('ready')
    expect(opened.workspace.enterpriseEvents.length).toBeGreaterThan(0)
    expect(opened.workspace.inboxItems.length).toBeGreaterThan(0)
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.demo)).schemaVersion).toBe(SCHEMA_VERSION)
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
  it('a V0.1 backup imports into the current version with defaults', () => {
    const v1Backup = JSON.stringify(toV1Workspace(buildDemoWorkspace({ now: OLD })), null, 2)
    const parsed = parseBackup(v1Backup)
    expect(parsed.ok).toBe(true)
    expect(parsed.summary.schemaVersion).toBe(SCHEMA_VERSION)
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

describe('Personal V0.3 data (V0.4, §8.4)', () => {
  /** A V0.3 Personal workspace as stored by the V0.3 app. */
  const storedV3Personal = () => JSON.stringify({ ...toV3Workspace(buildDemoWorkspace({ now: OLD })), lastUpdatedAt: OLD.toISOString() })

  it('opens migrated to schema 4, keeps every record, and is not written until the user saves', () => {
    const raw = storedV3Personal()
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: raw })
    const before = JSON.parse(raw)

    const opened = openWorkspace(service, 'personal', { now: NOW })
    expect(opened.status).toBe('ready')
    expect(opened.workspace.schemaVersion).toBe(4)
    for (const collection of V4_COLLECTIONS) expect(opened.workspace[collection]).toEqual([])
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(raw) // read-only so far

    const created = createRecord(opened.workspace, 'contacts', { name: 'First V0.4 contact' }, { now: NOW })
    service.writeWorkspace('personal', stampWorkspace(created.workspace, NOW))
    const stored = JSON.parse(storage.getItem(STORAGE_KEYS.personal))
    expect(stored.schemaVersion).toBe(4)
    expect(stored.contacts).toHaveLength(1)
    for (const collection of Object.keys(before).filter((key) => Array.isArray(before[key]))) {
      expect(withoutV4Fields(collection, stored[collection]), collection).toEqual(before[collection])
      expect(v4FieldsNotDefault(collection, stored[collection]), collection).toEqual([])
      expect(stored[collection].map((r) => r.updatedAt), collection).toEqual(before[collection].map((r) => r.updatedAt))
    }
    expect(stored.settings).toEqual(before.settings)
  })

  it('stored V0.3 Demo data is replaced by fresh V0.4 sample data; Personal is untouched', () => {
    const personal = storedV3Personal()
    const demo = JSON.stringify(toV3Workspace(buildDemoWorkspace({ now: OLD })))
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: personal, [STORAGE_KEYS.demo]: demo })
    const opened = openWorkspace(service, 'demo', { now: NOW })
    expect(opened.status).toBe('ready')
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.demo)).schemaVersion).toBe(4)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(personal)
  })

  it('a V0.3 backup imports into V0.4; a broken one changes nothing', () => {
    const personal = storedV3Personal()
    const { storage, service } = setup({ [STORAGE_KEYS.personal]: personal })
    const parsed = parseBackup(JSON.stringify(toV3Workspace(buildDemoWorkspace({ now: OLD }))))
    expect(parsed.ok).toBe(true)
    expect(parsed.summary.schemaVersion).toBe(4)
    expect(importPersonal(service, parsed.workspace, { now: NOW }).ok).toBe(true)
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.personal)).schemaVersion).toBe(4)

    const afterGood = storage.getItem(STORAGE_KEYS.personal)
    const broken = toV3Workspace(buildDemoWorkspace({ now: OLD }))
    broken.roadmapActions[0].milestoneId = 'missing'
    expect(parseBackup(JSON.stringify(broken)).ok).toBe(false) // rejected before anything is written
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(afterGood)
  })
})
