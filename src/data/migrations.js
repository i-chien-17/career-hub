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

/** Collections introduced by schema 2. */
const V2_COLLECTIONS = ['enterpriseEvents', 'inboxItems']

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
]

/**
 * @param {unknown} data parsed JSON
 * @returns {{ ok: true, data: object, fromVersion: number } | { ok: false, code: string, message: string }}
 *   fromVersion: the schema version the data had before migrating
 */
export function migrateWorkspace(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, code: 'invalid_root', message: 'The data is not a Career Hub workspace object.' }
  }

  let version = data.schemaVersion
  if (!Number.isInteger(version) || version < 1) {
    return { ok: false, code: 'unsupported_version', message: `Unknown schema version: ${JSON.stringify(version)}.` }
  }
  if (version > SCHEMA_VERSION) {
    return {
      ok: false,
      code: 'unsupported_version',
      message: `This data was created by a newer version of Career Hub (schema ${version}). This app supports schema ${SCHEMA_VERSION}.`,
    }
  }

  let current = data
  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS.find((migration) => migration.from === version)
    if (!step) {
      return { ok: false, code: 'unsupported_version', message: `No migration from schema ${version}.` }
    }
    current = step.migrate(current)
    version = step.to
  }
  return { ok: true, data: current, fromVersion: data.schemaVersion }
}
