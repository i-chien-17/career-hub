/**
 * Workspace-level flows on top of storageService (02 §A1, §C2, §C4).
 * Framework-free so it can be tested with an in-memory storage.
 *
 * App state shape returned by load/open:
 *   { status: 'welcome' | 'ready' | 'error' | 'unavailable',
 *     active: 'personal' | 'demo' | null,
 *     workspace: object | null,
 *     error: { code, message, errors } | null,
 *     personalExists: boolean }
 *
 * Isolation rule: functions that act on one workspace only ever write that
 * workspace's key. Nothing here deletes stored data.
 */
import { buildDemoWorkspace } from '../data/demoData.js'
import { createEmptyWorkspace } from '../data/schema.js'

function state(service, fields) {
  return {
    status: 'ready',
    active: null,
    workspace: null,
    error: null,
    personalExists: service.hasWorkspace('personal'),
    ...fields,
  }
}

/** Seeds the Demo key once if it is missing. Existing Demo data is never recalculated. */
export function ensureDemo(service, { now = new Date() } = {}) {
  if (service.hasWorkspace('demo')) return { ok: true, seeded: false }
  const result = service.writeWorkspace('demo', buildDemoWorkspace({ now }))
  return result.ok ? { ok: true, seeded: true } : { ok: false, message: result.message }
}

/** Replaces Demo with freshly generated sample data. Writes only the Demo key. */
export function resetDemo(service, { now = new Date() } = {}) {
  const workspace = buildDemoWorkspace({ now })
  const result = service.writeWorkspace('demo', workspace)
  return result.ok ? { ok: true, workspace } : { ok: false, message: result.message }
}

/** Creates an empty Personal workspace if none exists. Never overwrites existing data. */
export function createPersonalWorkspace(service, { now = new Date() } = {}) {
  if (service.hasWorkspace('personal')) return { ok: true, created: false }
  const workspace = { ...createEmptyWorkspace(), lastUpdatedAt: now.toISOString() }
  const result = service.writeWorkspace('personal', workspace)
  return result.ok ? { ok: true, created: true } : { ok: false, message: result.message }
}

/**
 * Explicit reset after the user confirmed it twice on the data error screen:
 * Personal → empty workspace; Demo → fresh sample data.
 */
export function resetWorkspace(service, kind, { now = new Date() } = {}) {
  const workspace =
    kind === 'demo' ? buildDemoWorkspace({ now }) : { ...createEmptyWorkspace(), lastUpdatedAt: now.toISOString() }
  const result = service.writeWorkspace(kind, workspace)
  return result.ok ? { ok: true, workspace } : { ok: false, message: result.message }
}

/**
 * Opens one workspace and returns the resulting app state.
 * Demo is seeded on first open. A missing Personal workspace returns the
 * welcome state (the UI then offers to create it).
 */
export function openWorkspace(service, kind, { now = new Date() } = {}) {
  if (!service.isAvailable()) {
    return state(service, {
      status: 'unavailable',
      active: kind,
      error: { code: 'unavailable', message: 'Browser storage is not available.', errors: [] },
    })
  }

  if (kind === 'demo') {
    const seeded = ensureDemo(service, { now })
    if (!seeded.ok) {
      return state(service, { status: 'unavailable', active: kind, error: { code: 'write_failed', message: seeded.message, errors: [] } })
    }
  }

  const result = service.readWorkspace(kind)
  switch (result.status) {
    case 'ok':
      return state(service, { status: 'ready', active: kind, workspace: result.workspace })
    case 'corrupted':
      return state(service, {
        status: 'error',
        active: kind,
        error: { code: result.code, message: result.message, errors: result.errors },
      })
    case 'unavailable':
      return state(service, { status: 'unavailable', active: kind, error: { code: 'unavailable', message: result.message, errors: [] } })
    default:
      // missing Personal workspace
      return state(service, { status: 'welcome', active: null })
  }
}

/**
 * First load (02 §A1): welcome only when no Personal workspace exists and no
 * workspace was selected before; otherwise open the remembered workspace
 * (or Personal when it exists but nothing was remembered).
 */
export function loadInitialState(service, { now = new Date() } = {}) {
  if (!service.isAvailable()) return openWorkspace(service, 'personal', { now })

  const { activeWorkspace } = service.readMeta()
  if (activeWorkspace) return openWorkspace(service, activeWorkspace, { now })
  if (service.hasWorkspace('personal')) return openWorkspace(service, 'personal', { now })
  return state(service, { status: 'welcome', active: null })
}
