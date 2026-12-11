import { describe, expect, it, vi } from 'vitest'
import { STORAGE_KEYS, createEmptyWorkspace } from '../data/schema.js'
import { createMemoryStorage } from '../test/memoryStorage.js'
import { createStorageService } from './storageService.js'

const valid = () => JSON.stringify({ ...createEmptyWorkspace(), lastUpdatedAt: '2026-12-01T00:00:00.000Z' })

describe('readWorkspace', () => {
  it('reports missing, ok, and corrupted data without modifying it', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.personal]: '{not json',
      [STORAGE_KEYS.demo]: valid(),
    })
    const service = createStorageService({ storage, eventTarget: null })

    expect(service.readWorkspace('demo').status).toBe('ok')

    const corrupted = service.readWorkspace('personal')
    expect(corrupted).toMatchObject({ status: 'corrupted', code: 'invalid_json' })
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe('{not json') // untouched

    storage.removeItem(STORAGE_KEYS.demo)
    expect(service.readWorkspace('demo').status).toBe('missing')
  })

  it('treats newer schema versions and invalid records as corrupted', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.personal]: JSON.stringify({ ...createEmptyWorkspace(), schemaVersion: 9 }),
      [STORAGE_KEYS.demo]: JSON.stringify({ ...createEmptyWorkspace(), opportunities: [{ id: 'x' }] }),
    })
    const service = createStorageService({ storage, eventTarget: null })
    expect(service.readWorkspace('personal')).toMatchObject({ status: 'corrupted', code: 'unsupported_version' })
    const invalid = service.readWorkspace('demo')
    expect(invalid.status).toBe('corrupted')
    expect(invalid.errors.length).toBeGreaterThan(0)
  })

  it('returns the raw string exactly as stored', () => {
    const storage = createMemoryStorage({ [STORAGE_KEYS.personal]: '  weird {{ data' })
    expect(createStorageService({ storage, eventTarget: null }).readRaw('personal')).toBe('  weird {{ data')
  })

  it('reports unavailable storage instead of throwing', () => {
    const service = createStorageService({ storage: null, eventTarget: null })
    expect(service.isAvailable()).toBe(false)
    expect(service.readWorkspace('personal').status).toBe('unavailable')
    expect(service.writeWorkspace('personal', createEmptyWorkspace()).ok).toBe(false)
  })

  it('handles getItem throwing (blocked site data)', () => {
    const storage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
    }
    expect(createStorageService({ storage, eventTarget: null }).readWorkspace('personal').status).toBe('unavailable')
  })
})

describe('writeWorkspace', () => {
  it('reports quota errors and leaves existing data unchanged', () => {
    const storage = createMemoryStorage({ [STORAGE_KEYS.personal]: valid() }, { failWrites: true })
    const service = createStorageService({ storage, eventTarget: null })
    const before = storage.getItem(STORAGE_KEYS.personal)

    const result = service.writeWorkspace('personal', { ...createEmptyWorkspace(), lastUpdatedAt: '2026-12-08T00:00:00.000Z' })
    expect(result.ok).toBe(false)
    expect(result.message).toMatch(/storage is full/)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(before)
  })

  it('writes only the requested key', () => {
    const storage = createMemoryStorage({ [STORAGE_KEYS.personal]: valid() })
    const service = createStorageService({ storage, eventTarget: null })
    const before = storage.getItem(STORAGE_KEYS.personal)
    service.writeWorkspace('demo', createEmptyWorkspace())
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(before)
    expect(storage.getItem(STORAGE_KEYS.demo)).not.toBeNull()
  })
})

describe('meta', () => {
  it('falls back to defaults for missing or invalid meta', () => {
    const storage = createMemoryStorage({ [STORAGE_KEYS.meta]: '{"activeWorkspace":"admin","lastExportAt":"yesterday"}' })
    expect(createStorageService({ storage, eventTarget: null }).readMeta()).toEqual({
      activeWorkspace: null,
      lastExportAt: null,
      lastImportAt: null,
      dismissedTips: [],
      locale: null,
    })
    storage.setItem(STORAGE_KEYS.meta, 'garbage')
    expect(createStorageService({ storage, eventTarget: null }).readMeta().activeWorkspace).toBeNull()
  })

  it('round-trips valid meta', () => {
    const service = createStorageService({ storage: createMemoryStorage(), eventTarget: null })
    const meta = { activeWorkspace: 'demo', lastExportAt: '2026-12-08T00:00:00.000Z', lastImportAt: null, dismissedTips: ['welcome'], locale: 'zh-TW' }
    service.writeMeta(meta)
    expect(service.readMeta()).toEqual(meta)
  })

  it('reads dismissedTips from V0.1 meta as [] and drops invalid or duplicate tip ids', () => {
    const storage = createMemoryStorage({ [STORAGE_KEYS.meta]: '{"activeWorkspace":"personal","lastExportAt":null,"lastImportAt":null}' })
    expect(createStorageService({ storage, eventTarget: null }).readMeta().dismissedTips).toEqual([])
    storage.setItem(STORAGE_KEYS.meta, '{"dismissedTips":["a",3,"","a","b"]}')
    expect(createStorageService({ storage, eventTarget: null }).readMeta().dismissedTips).toEqual(['a', 'b'])
  })
})

describe('subscribe (cross-tab storage events)', () => {
  const storageEvent = (key, storageArea) => Object.assign(new Event('storage'), { key, storageArea })

  it('relays changes to our keys and ignores others', () => {
    const storage = createMemoryStorage()
    const target = new EventTarget()
    const listener = vi.fn()
    const unsubscribe = createStorageService({ storage, eventTarget: target }).subscribe(listener)

    target.dispatchEvent(storageEvent(STORAGE_KEYS.personal, storage))
    target.dispatchEvent(storageEvent(STORAGE_KEYS.meta, storage))
    target.dispatchEvent(storageEvent('some_other_app_key', storage))
    target.dispatchEvent(storageEvent(null, storage)) // localStorage.clear()
    target.dispatchEvent(storageEvent(STORAGE_KEYS.demo, {})) // sessionStorage or another area

    expect(listener.mock.calls.map(([arg]) => arg.name)).toEqual(['personal', 'meta', 'all'])

    unsubscribe()
    target.dispatchEvent(storageEvent(STORAGE_KEYS.personal, storage))
    expect(listener).toHaveBeenCalledTimes(3)
  })
})

describe('atomic batch write (V0.4 §4.6.7)', () => {
  it('a failed write of a createRecords batch leaves storage exactly as it was', async () => {
    const { createRecord, createRecords, stampWorkspace } = await import('../data/workspaceOps.js')
    let ws = createEmptyWorkspace()
    const goal = createRecord(ws, 'roadmapGoals', { title: 'Goal' })
    ws = goal.workspace
    const storage = createMemoryStorage({ [STORAGE_KEYS.personal]: JSON.stringify(stampWorkspace(ws)) }, { failWrites: true })
    const service = createStorageService({ storage, eventTarget: null })
    const before = storage.getItem(STORAGE_KEYS.personal)

    const batch = createRecords(ws, [
      { key: 'm0', collection: 'roadmapMilestones', input: { goalId: goal.record.id, title: 'M' } },
      { collection: 'roadmapActions', parents: { milestoneId: 'm0' }, input: { title: 'A' } },
    ])
    expect(batch.ok).toBe(true)
    expect(service.writeWorkspace('personal', stampWorkspace(batch.workspace)).ok).toBe(false)
    expect(storage.getItem(STORAGE_KEYS.personal)).toBe(before)
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.personal)).roadmapMilestones).toHaveLength(0)
  })
})
