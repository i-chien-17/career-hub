/**
 * The ONLY module that touches LocalStorage (02 §C1).
 *
 * - Reads never throw: they report missing / ok / corrupted / unavailable.
 * - Corrupted data is reported, never modified or removed here (02 §C2).
 * - Writes report failures (quota exceeded, private mode, blocked storage)
 *   instead of failing silently.
 * - `subscribe` relays `storage` events from other tabs (02 §C3).
 *
 * The Storage object is injectable so tests can use an in-memory storage.
 */
import { migrateWorkspace } from '../data/migrations.js'
import { STORAGE_KEYS, createDefaultMeta } from '../data/schema.js'
import { isSupportedLocale } from '../i18n/locales.js'
import { validateWorkspace } from '../data/validators.js'
import { isValidIsoTimestamp } from '../utils/date.js'

const KEY_TO_NAME = Object.fromEntries(Object.entries(STORAGE_KEYS).map(([name, key]) => [key, name]))

function getBrowserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null // access itself can throw when site data is blocked
  }
}

function describeWriteError(error) {
  const quota =
    error?.name === 'QuotaExceededError' ||
    error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error?.code === 22 ||
    error?.code === 1014
  return quota
    ? 'Browser storage is full. Export a backup and remove some data, then try again.'
    : 'Browser storage is not available (it may be blocked or in a restricted private mode).'
}

/**
 * @param {{ storage?: Storage | null, eventTarget?: EventTarget | null }} [options]
 */
export function createStorageService({ storage = getBrowserStorage(), eventTarget = typeof window !== 'undefined' ? window : null } = {}) {
  function getRaw(key) {
    if (!storage) return { ok: false, message: describeWriteError(null) }
    try {
      return { ok: true, raw: storage.getItem(key) }
    } catch (error) {
      return { ok: false, message: describeWriteError(error) }
    }
  }

  function setRaw(key, value) {
    if (!storage) return { ok: false, message: describeWriteError(null) }
    try {
      storage.setItem(key, value)
      return { ok: true }
    } catch (error) {
      return { ok: false, message: describeWriteError(error) }
    }
  }

  return {
    isAvailable: () => storage !== null,

    /** True when a value exists under the workspace key (even if corrupted). */
    hasWorkspace(kind) {
      const result = getRaw(STORAGE_KEYS[kind])
      return result.ok && result.raw !== null
    },

    /** The stored string exactly as found (for "Download Raw Data"). */
    readRaw(kind) {
      const result = getRaw(STORAGE_KEYS[kind])
      return result.ok ? result.raw : null
    },

    /**
     * @returns {{ status: 'missing' }
     *   | { status: 'ok', workspace: object }
     *   | { status: 'corrupted', code: string, message: string, errors: object[] }
     *   | { status: 'unavailable', message: string }}
     */
    readWorkspace(kind) {
      const result = getRaw(STORAGE_KEYS[kind])
      if (!result.ok) return { status: 'unavailable', message: result.message }
      if (result.raw === null) return { status: 'missing' }

      let parsed
      try {
        parsed = JSON.parse(result.raw)
      } catch {
        return { status: 'corrupted', code: 'invalid_json', message: 'The stored data is not valid JSON.', errors: [] }
      }

      const migrated = migrateWorkspace(parsed)
      if (!migrated.ok) return { status: 'corrupted', code: migrated.code, message: migrated.message, errors: [] }

      const validation = validateWorkspace(migrated.data)
      if (!validation.ok) {
        return {
          status: 'corrupted',
          code: validation.errors[0].code,
          message: 'The stored data does not match the expected format.',
          errors: validation.errors,
        }
      }
      // fromVersion < SCHEMA_VERSION: migrated in memory only (stored data unchanged).
      return { status: 'ok', workspace: validation.workspace, fromVersion: migrated.fromVersion }
    },

    /** @returns {{ ok: true } | { ok: false, message: string }} */
    writeWorkspace(kind, workspace) {
      let serialized
      try {
        serialized = JSON.stringify(workspace)
      } catch {
        return { ok: false, message: 'The data could not be serialized.' }
      }
      return setRaw(STORAGE_KEYS[kind], serialized)
    },

    /** App meta; invalid or missing values fall back to defaults (meta is not user data). */
    readMeta() {
      const defaults = createDefaultMeta()
      const result = getRaw(STORAGE_KEYS.meta)
      if (!result.ok || result.raw === null) return defaults
      try {
        const parsed = JSON.parse(result.raw)
        return {
          activeWorkspace: ['personal', 'demo'].includes(parsed?.activeWorkspace) ? parsed.activeWorkspace : null,
          lastExportAt: isValidIsoTimestamp(parsed?.lastExportAt) ? parsed.lastExportAt : null,
          lastImportAt: isValidIsoTimestamp(parsed?.lastImportAt) ? parsed.lastImportAt : null,
          dismissedTips: Array.isArray(parsed?.dismissedTips)
            ? [...new Set(parsed.dismissedTips.filter((tip) => typeof tip === 'string' && tip))]
            : [],
          // V0.3: interface language; null = not chosen yet (detect from the browser).
          locale: isSupportedLocale(parsed?.locale) ? parsed.locale : null,
        }
      } catch {
        return defaults
      }
    },

    writeMeta(meta) {
      return setRaw(STORAGE_KEYS.meta, JSON.stringify(meta))
    },

    /**
     * Calls `listener({ name })` when another tab changes one of our keys.
     * name: 'personal' | 'demo' | 'meta' | 'all' (storage was cleared).
     * @returns {() => void} unsubscribe
     */
    subscribe(listener) {
      if (!eventTarget) return () => {}
      const handler = (event) => {
        if (storage && event.storageArea && event.storageArea !== storage) return
        if (event.key === null) {
          listener({ name: 'all' })
          return
        }
        const name = KEY_TO_NAME[event.key]
        if (name) listener({ name })
      }
      eventTarget.addEventListener('storage', handler)
      return () => eventTarget.removeEventListener('storage', handler)
    },
  }
}
