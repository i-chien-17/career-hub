/**
 * Schema migration strategy (02 §C1, 05_V0.2_P0_Inventory §3.7).
 *
 * Each entry upgrades one version: { from, to, migrate(data) }.
 * migrateWorkspace applies them in order until SCHEMA_VERSION is reached.
 * Migrations are system actions: they never change a record's updatedAt or
 * the workspace's lastUpdatedAt, and never mutate their input. Data already at
 * SCHEMA_VERSION is returned as is, so migrating twice is harmless.
 *
 * Stored data is migrated in memory when read; it is written back in the new
 * format only on the next deliberate save.
 */
import { createDefaultSettings, SCHEMA_VERSION } from './schema.js'
import { t } from '../i18n/index.js'

/** Collections introduced by schema 2. */
const V2_COLLECTIONS = ['enterpriseEvents', 'inboxItems']

/** Collections introduced by schema 3 (V0.3: Career Roadmap, Coffee Chat). */
const V3_COLLECTIONS = ['roadmapGoals', 'roadmapMilestones', 'roadmapActions', 'coffeeChats', 'coffeeChatQuestions']

/** Collections introduced by schema 4 (V0.4 §8.3). */
const V4_COLLECTIONS = ['industries', 'companies', 'roles', 'resources', 'contacts', 'interviewPreparations', 'weeklyReviews']

export const MIGRATIONS = [
  {
    from: 1,
    to: 2,
    // New record fields (ratings, evaluation notes, knowledge links) are filled
    // with their defaults by validateWorkspace, like any missing optional field.
    migrate(data) {
      const next = { ...data, schemaVersion: 2 }
      if (next.settings === undefined) next.settings = createDefaultSettings()
      for (const collection of V2_COLLECTIONS) {
        if (next[collection] === undefined) next[collection] = []
      }
      return next
    },
  },
  {
    from: 2,
    to: 3,
    // Adds the V0.3 collections and the favourite built-in questions setting.
    // Existing records are not touched (08 §3.2).
    migrate(data) {
      const next = { ...data, schemaVersion: 3 }
      if (next.settings !== null && typeof next.settings === 'object' && !Array.isArray(next.settings)) {
        if (next.settings.favoriteBuiltinQuestionKeys === undefined) {
          next.settings = { ...next.settings, favoriteBuiltinQuestionKeys: [] }
        }
      } else if (next.settings === undefined) {
        next.settings = createDefaultSettings()
      }
      // Anything else in `settings` is left for validateWorkspace to reject.
      for (const collection of V3_COLLECTIONS) {
        if (next[collection] === undefined) next[collection] = []
      }
      return next
    },
  },
  {
    from: 3,
    to: 4,
    // Adds the V0.4 collections only (FR-DM-11). New fields on existing records
    // are filled with their defaults by validateWorkspace; no record content or
    // updatedAt changes, and no entity or link is created automatically (D1, D3).
    migrate(data) {
      const next = { ...data, schemaVersion: 4 }
      for (const collection of V4_COLLECTIONS) {
        if (next[collection] === undefined) next[collection] = []
      }
      return next
    },
  },
]

/**
 * @param {unknown} data parsed JSON
 * @returns {{ ok: true, data: object, fromVersion: number } | { ok: false, code: string, message: string }}
 *   fromVersion: the schema version the data had before migrating
 */
export function migrateWorkspace(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, code: 'invalid_root', message: t('dataFormat.notWorkspace') }
  }

  let version = data.schemaVersion
  if (!Number.isInteger(version) || version < 1) {
    return { ok: false, code: 'unsupported_version', message: t('dataFormat.unknownVersion', { version: JSON.stringify(version) }) }
  }
  if (version > SCHEMA_VERSION) {
    return {
      ok: false,
      code: 'unsupported_version',
      message: t('dataFormat.newerVersion', { version, supported: SCHEMA_VERSION }),
    }
  }

  let current = data
  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS.find((migration) => migration.from === version)
    if (!step) {
      return { ok: false, code: 'unsupported_version', message: t('dataFormat.noMigration', { version }) }
    }
    current = step.migrate(current)
    version = step.to
  }
  return { ok: true, data: current, fromVersion: data.schemaVersion }
}
