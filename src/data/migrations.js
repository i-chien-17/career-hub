/**
 * Schema migration strategy (02 §C1). V0.1 supports only schemaVersion 1.
 *
 * Future versions add an entry to MIGRATIONS: { from: 1, to: 2, migrate(data) }.
 * migrateWorkspace applies them in order until SCHEMA_VERSION is reached.
 * Migrations are system actions and must not change any record's updatedAt.
 */
import { SCHEMA_VERSION } from './schema.js'

const MIGRATIONS = []

/**
 * @param {unknown} data parsed JSON
 * @returns {{ ok: true, data: object } | { ok: false, code: string, message: string }}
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
  return { ok: true, data: current }
}
