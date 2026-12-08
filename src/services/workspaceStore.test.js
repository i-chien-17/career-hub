import { describe, expect, it } from 'vitest'
import { createRecord } from '../data/workspaceOps.js'
import { parseBackup } from '../data/backup.js'
import { STORAGE_KEYS } from '../data/schema.js'
import { createMemoryStorage } from '../test/memoryStorage.js'
import { createStorageService } from './storageService.js'
import {
  createPersonalWorkspace,
  ensureDemo,
  exportPersonal,
  importPersonal,
  readPersonalSummary,
  loadInitialState,
  openWorkspace,
  resetDemo,
  resetWorkspace,
} from './workspaceStore.js'

const DAY1 = new Date(2026, 11, 8, 9, 0)
const DAY2 = new Date(2027, 0, 20, 9, 0)

function setup(initial = {}, options) {
  const storage = createMemoryStorage(initial, options)
  return { storage, service: createStorageService({ storage, eventTarget: null }) }
}

describe('first visit (02 §A1)', () => {
  it('shows welcome when no Personal workspace exists and nothing was selected', () => {
    const { service, storage } = setup()
    expect(loadInitialState(service, { now: DAY1 })).toMatchObject({ status: 'welcome', active: null, personalExists: false })
    expect(storage.length).toBe(0) // nothing written just by visiting
  })

  it('opens Personal when it exists even without meta', () => {
    const { service } = setup()
    createPersonalWorkspace(service, { now: DAY1 })
    expect(loadInitialState(service, { now: DAY1 })).toMatchObject({ status: 'ready', active: 'personal', personalExists: true })
  })

  it('opens the remembered Demo workspace and seeds it if missing', () => {
    const { service, storage } = setup({ [STORAGE_KEYS.meta]: JSON.stringify({ activeWorkspace: 'demo' }) })
    const state = loadInitialState(service, { now: DAY1 })
    expect(state).toMatchObject({ status: 'ready', active: 'demo' })
    expect(state.workspace.opportunities.length).toBeGreaterThan(0)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBeNull()
  })

  it('returns welcome if Personal was remembered but has been removed', () => {
    const { service } = setup({ [STORAGE_KEYS.meta]: JSON.stringify({ activeWorkspace: 'personal' }) })
    expect(loadInitialState(service, { now: DAY1 }).status).toBe('welcome')
  })
})

describe('createPersonalWorkspace', () => {
  it('creates an empty workspace once and never overwrites existing data', () => {
    const { service, storage } = setup()
    expect(createPersonalWorkspace(service, { now: DAY1 })).toEqual({ ok: true, created: true })
    const first = storage.getItem(STORAGE_KEYS.personal)
    expect(createPersonalWorkspace(service, { now: DAY2 })).toEqual({ ok: true, created: false })
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(first)
  })

  it('reports write failures', () => {
    const { service } = setup({}, { failWrites: true })
    expect(createPersonalWorkspace(service).ok).toBe(false)
  })
})

describe('Demo dates are computed once and stored (02 §C4)', () => {
  it('does not recalculate an existing Demo on later opens', () => {
    const { service, storage } = setup()
    ensureDemo(service, { now: DAY1 })
    const stored = storage.getItem(STORAGE_KEYS.demo)

    expect(ensureDemo(service, { now: DAY2 })).toEqual({ ok: true, seeded: false })
    openWorkspace(service, 'demo', { now: DAY2 })
    expect(storage.getItem(STORAGE_KEYS.demo)).toBe(stored)
  })

  it('reset recalculates dates relative to the reset day', () => {
    const { service } = setup()
    ensureDemo(service, { now: DAY1 })
    const lumen = (ws) => ws.opportunities.find((o) => o.company === 'Lumen Data Co.')
    const before = lumen(openWorkspace(service, 'demo', { now: DAY1 }).workspace).deadline
    const reset = resetDemo(service, { now: DAY2 })
    expect(before).toBe('2026-12-13')
    expect(lumen(reset.workspace).deadline).toBe('2027-01-25')
  })
})

describe('Personal / Demo isolation', () => {
  function personalWithData(service) {
    createPersonalWorkspace(service, { now: DAY1 })
    const ws = openWorkspace(service, 'personal', { now: DAY1 }).workspace
    const result = createRecord(ws, 'opportunities', { company: 'My Co', position: 'Analyst', category: 'full_time' }, { now: DAY1 })
    service.writeWorkspace('personal', result.workspace)
  }

  it('Demo seed, Demo writes, and Demo reset leave Personal byte-identical', () => {
    const { service, storage } = setup()
    personalWithData(service)
    const personalBefore = storage.getItem(STORAGE_KEYS.personal)

    ensureDemo(service, { now: DAY1 })
    const demo = openWorkspace(service, 'demo', { now: DAY1 }).workspace
    service.writeWorkspace('demo', { ...demo, opportunities: [] })
    resetDemo(service, { now: DAY2 })
    resetWorkspace(service, 'demo', { now: DAY2 })

    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(personalBefore)
  })

  it('Personal changes never touch Demo', () => {
    const { service, storage } = setup()
    ensureDemo(service, { now: DAY1 })
    const demoBefore = storage.getItem(STORAGE_KEYS.demo)
    personalWithData(service)
    resetWorkspace(service, 'personal', { now: DAY2 })
    expect(storage.getItem(STORAGE_KEYS.demo)).toBe(demoBefore)
  })

  it('a failed Demo reset leaves both workspaces unchanged', () => {
    const { service, storage } = setup()
    personalWithData(service)
    ensureDemo(service, { now: DAY1 })
    const snapshot = storage.snapshot()
    storage.failWrites = true
    expect(resetDemo(service, { now: DAY2 }).ok).toBe(false)
    expect(storage.snapshot()).toEqual(snapshot)
  })
})

describe('corrupted data (02 §C2)', () => {
  it('opens to an error state and leaves the stored string untouched', () => {
    const { service, storage } = setup({
      [STORAGE_KEYS.personal]: '{"schemaVersion":1,"opportunities":',
      [STORAGE_KEYS.meta]: JSON.stringify({ activeWorkspace: 'personal' }),
    })
    const state = loadInitialState(service, { now: DAY1 })
    expect(state).toMatchObject({ status: 'error', active: 'personal', error: { code: 'invalid_json' } })
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe('{"schemaVersion":1,"opportunities":')
    expect(service.readRaw('personal')).toBe('{"schemaVersion":1,"opportunities":')
  })

  it('explicit reset replaces only the affected workspace', () => {
    const { service, storage } = setup({ [STORAGE_KEYS.personal]: 'broken' })
    ensureDemo(service, { now: DAY1 })
    const demoBefore = storage.getItem(STORAGE_KEYS.demo)

    expect(resetWorkspace(service, 'personal', { now: DAY2 }).ok).toBe(true)
    expect(openWorkspace(service, 'personal', { now: DAY2 })).toMatchObject({ status: 'ready' })
    expect(openWorkspace(service, 'personal', { now: DAY2 }).workspace.opportunities).toEqual([])
    expect(storage.getItem(STORAGE_KEYS.demo)).toBe(demoBefore)
  })

  it('a corrupted Demo is not re-seeded automatically', () => {
    const { service, storage } = setup({ [STORAGE_KEYS.demo]: 'broken' })
    expect(openWorkspace(service, 'demo', { now: DAY1 }).status).toBe('error')
    expect(storage.getItem(STORAGE_KEYS.demo)).toBe('broken')
  })
})

describe('unavailable storage', () => {
  it('reports unavailable instead of throwing', () => {
    const service = createStorageService({ storage: null, eventTarget: null })
    expect(loadInitialState(service).status).toBe('unavailable')
  })
})

describe('backup (02 §A7): always the Personal workspace', () => {
  it('export needs a Personal workspace', () => {
    const { service } = setup()
    expect(exportPersonal(service, { now: DAY1 })).toMatchObject({ ok: false, message: expect.stringMatching(/no Personal workspace/) })
  })

  it('exports Personal (not Demo) while Demo is active, and records lastExportAt', () => {
    const { service } = setup()
    createPersonalWorkspace(service, { now: DAY1 })
    ensureDemo(service, { now: DAY1 })
    service.writeMeta({ ...service.readMeta(), activeWorkspace: 'demo' })

    const result = exportPersonal(service, { now: DAY2 })
    expect(result.ok).toBe(true)
    expect(result.filename).toBe('career-hub-personal-2027-01-20.json')
    const parsed = parseBackup(result.text)
    expect(parsed.ok).toBe(true)
    expect(parsed.summary.total).toBe(0) // the empty Personal workspace, not the Demo sample data
    expect(service.readMeta()).toMatchObject({ activeWorkspace: 'demo', lastExportAt: DAY2.toISOString() })
  })

  it('does not export corrupted Personal data', () => {
    const { service } = setup({ [STORAGE_KEYS.personal]: '{broken' })
    expect(exportPersonal(service).ok).toBe(false)
  })

  it('import replaces Personal in one write, leaves Demo byte-identical, switches to Personal', () => {
    const { service, storage } = setup()
    createPersonalWorkspace(service, { now: DAY1 })
    ensureDemo(service, { now: DAY1 })
    const demoBefore = storage.getItem(STORAGE_KEYS.demo)

    // Back up the Demo data and import it as Personal (valid, non-empty workspace).
    const parsed = parseBackup(storage.getItem(STORAGE_KEYS.demo))
    expect(importPersonal(service, parsed.workspace, { now: DAY2 })).toEqual({ ok: true })

    expect(storage.getItem(STORAGE_KEYS.demo)).toBe(demoBefore)
    expect(service.readWorkspace('personal').workspace).toEqual(parsed.workspace)
    expect(service.readMeta()).toMatchObject({ activeWorkspace: 'personal', lastImportAt: DAY2.toISOString() })
  })

  it('a failed write changes nothing', () => {
    const { service, storage } = setup()
    createPersonalWorkspace(service, { now: DAY1 })
    const before = storage.snapshot()
    storage.failWrites = true
    const parsed = parseBackup(JSON.stringify({ ...JSON.parse(before[STORAGE_KEYS.personal]) }))
    const result = importPersonal(service, parsed.workspace, { now: DAY2 })
    expect(result.ok).toBe(false)
    expect(storage.snapshot()).toEqual(before)
  })
})

describe('readPersonalSummary (import confirmation)', () => {
  it('counts Personal records while Demo is active, without writing anything', () => {
    const { service, storage } = setup()
    ensureDemo(service, { now: DAY1 })
    // Personal with real records: import a copy of the Demo data as Personal.
    const demo = parseBackup(storage.getItem(STORAGE_KEYS.demo)).workspace
    importPersonal(service, demo, { now: DAY1 })
    service.writeMeta({ ...service.readMeta(), activeWorkspace: 'demo' })
    const before = storage.snapshot()

    const summary = readPersonalSummary(service)
    expect(summary.status).toBe('ok')
    expect(summary.counts.opportunities).toBe(demo.opportunities.length)
    expect(summary.counts.calendarEvents).toBe(demo.calendarEvents.length)
    expect(summary.total).toBe(Object.values(summary.counts).reduce((a, b) => a + b, 0))
    expect(summary.total).toBeGreaterThan(0)
    expect(storage.snapshot()).toEqual(before)
  })

  it('counts an empty Personal workspace as zero records', () => {
    const { service } = setup()
    createPersonalWorkspace(service, { now: DAY1 })
    const summary = readPersonalSummary(service)
    expect(summary).toMatchObject({ status: 'ok', total: 0 })
    expect(Object.values(summary.counts).every((n) => n === 0)).toBe(true)
  })

  it('reports missing when there is no Personal workspace', () => {
    const { service } = setup()
    ensureDemo(service, { now: DAY1 })
    expect(readPersonalSummary(service)).toEqual({ status: 'missing' })
  })

  it('reports unreadable for corrupted Personal data and leaves it untouched', () => {
    const { service, storage } = setup({ [STORAGE_KEYS.personal]: '{broken' })
    expect(readPersonalSummary(service).status).toBe('unreadable')
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe('{broken')
  })
})
