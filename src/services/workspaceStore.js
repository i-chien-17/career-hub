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
import { countRecords, exportFilename, serializeWorkspace, totalRecords } from '../data/backup.js'
import { buildDemoWorkspace } from '../data/demoData.js'
import { SCHEMA_VERSION, createEmptyWorkspace } from '../data/schema.js'
import { getLocalToday } from '../utils/date.js'
import { t } from '../i18n/index.js'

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

/**
 * Seeds the Demo key once if it is missing. Existing Demo data is never recalculated,
 * so switching the language later does not change it (D22).
 * locale: Demo text language; defaults to the active interface language.
 */
export function ensureDemo(service, { now = new Date(), locale } = {}) {
  if (service.hasWorkspace('demo')) return { ok: true, seeded: false }
  const result = service.writeWorkspace('demo', buildDemoWorkspace({ now, locale }))
  return result.ok ? { ok: true, seeded: true } : { ok: false, message: result.message }
}

/** Replaces Demo with freshly generated sample data in the current language. Writes only the Demo key. */
export function resetDemo(service, { now = new Date(), locale } = {}) {
  const workspace = buildDemoWorkspace({ now, locale })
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
export function resetWorkspace(service, kind, { now = new Date(), locale } = {}) {
  const workspace =
    kind === 'demo' ? buildDemoWorkspace({ now, locale }) : { ...createEmptyWorkspace(), lastUpdatedAt: now.toISOString() }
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
      error: { code: 'unavailable', message: t('storage.notAvailable'), errors: [] },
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
      // D14: Demo data from an older schema is replaced by fresh sample data so the
      // demo shows the current features. Personal data is only ever migrated.
      if (kind === 'demo' && result.fromVersion < SCHEMA_VERSION) {
        const reset = resetDemo(service, { now })
        if (reset.ok) return state(service, { status: 'ready', active: kind, workspace: reset.workspace })
      }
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

/* ---------------- backup (02 §A7): always the Personal workspace ---------------- */

/**
 * Builds the Personal export from storage (works while Demo is active).
 * Records lastExportAt in meta; a failed meta write does not block the export.
 * @returns {{ ok: true, filename, text } | { ok: false, message }}
 */
export function exportPersonal(service, { now = new Date() } = {}) {
  const result = service.readWorkspace('personal')
  if (result.status === 'missing') return { ok: false, message: t('storage.noPersonalToExport') }
  if (result.status !== 'ok') {
    return { ok: false, message: t('storage.personalUnreadableExport') }
  }
  service.writeMeta({ ...service.readMeta(), lastExportAt: now.toISOString() })
  return { ok: true, filename: exportFilename(getLocalToday(now)), text: serializeWorkspace(result.workspace) }
}

/**
 * Current Personal record counts for the import confirmation, read from
 * storage so it works whichever workspace is active. Read-only.
 * @returns {{ status: 'ok', counts: object, total: number }
 *         | { status: 'missing' }
 *         | { status: 'unreadable', message: string }}
 */
export function readPersonalSummary(service) {
  const result = service.readWorkspace('personal')
  if (result.status === 'missing') return { status: 'missing' }
  if (result.status !== 'ok') {
    return { status: 'unreadable', message: t('storage.personalUnreadableCount') }
  }
  return { status: 'ok', counts: countRecords(result.workspace), total: totalRecords(result.workspace) }
}

/**
 * Replaces the Personal workspace with an already validated workspace in a
 * single write (02 §A7 step 5). Demo is never touched. On failure nothing
 * changes. Records lastImportAt and makes Personal the active workspace.
 */
export function importPersonal(service, workspace, { now = new Date() } = {}) {
  const written = service.writeWorkspace('personal', workspace)
  if (!written.ok) return { ok: false, message: written.message }
  service.writeMeta({ ...service.readMeta(), activeWorkspace: 'personal', lastImportAt: now.toISOString() })
  return { ok: true }
}
