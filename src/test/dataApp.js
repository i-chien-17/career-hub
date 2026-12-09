/**
 * Test harness: an "app" driven through the real data layer
 * (storage service → workspace store → record operations), with the same
 * compute → stamp → write order as WorkspaceProvider. reload() opens a new
 * storage service on the same storage, like refreshing the page.
 */
import { expect } from 'vitest'
import { createRecord, deleteRecord, stampWorkspace, updateEvaluationWeights, updateRecord } from '../data/workspaceOps.js'
import { createStorageService } from '../services/storageService.js'
import { openWorkspace } from '../services/workspaceStore.js'
import { createMemoryStorage } from './memoryStorage.js'

export const TODAY = '2026-12-08'
export const NOW = new Date(2026, 11, 8, 10, 0)
let seq = 0
const createId = () => `id-${++seq}`

export function app(storage = createMemoryStorage()) {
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
    setWeights(kind, weights) {
      const result = updateEvaluationWeights(workspace, weights)
      expect(result.ok).toBe(true)
      if (result.changed) api.commit(result.workspace, kind)
    },
    reload() {
      return app(storage)
    },
  }
  return api
}
