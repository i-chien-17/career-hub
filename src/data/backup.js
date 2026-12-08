/**
 * Backup export / import (02 §A7, §B12.2). Pure: no storage access.
 * Import validates the whole file before anything is written.
 */
import { migrateWorkspace } from './migrations.js'
import { COLLECTIONS, SCHEMA_VERSION } from './schema.js'
import { validateWorkspace } from './validators.js'

export const MAX_REPORTED_ERRORS = 10

/** "career-hub-personal-2026-12-08.json" (today = local date). */
export const exportFilename = (today) => `career-hub-personal-${today}.json`

/** The workspace root object (02 §B1), pretty-printed. */
export function serializeWorkspace(workspace) {
  return `${JSON.stringify(workspace, null, 2)}\n`
}

/** Record count per collection, in schema order. */
export function countRecords(workspace) {
  return Object.fromEntries(COLLECTIONS.map((collection) => [collection, workspace[collection]?.length ?? 0]))
}

export const totalRecords = (workspace) => Object.values(countRecords(workspace)).reduce((sum, n) => sum + n, 0)

/**
 * Parses and validates a backup file's text.
 * @returns {{ ok: true, workspace: object, summary: { schemaVersion, lastUpdatedAt, counts, total } }
 *         | { ok: false, message: string, errors: string[], totalErrors: number }}
 *   errors: at most MAX_REPORTED_ERRORS located messages; totalErrors: all of them.
 */
export function parseBackup(text) {
  const fail = (message, errors = []) => ({
    ok: false,
    message,
    errors: errors.slice(0, MAX_REPORTED_ERRORS),
    totalErrors: errors.length,
  })

  if (typeof text !== 'string' || text.trim() === '') return fail('The file is empty.')

  let parsed
  try {
    // Strip a UTF-8 byte order mark some editors add.
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch (error) {
    return fail(`The file is not valid JSON (${error.message}).`)
  }

  const migrated = migrateWorkspace(parsed)
  if (!migrated.ok) return fail(migrated.message)

  const result = validateWorkspace(migrated.data)
  if (!result.ok) {
    const messages = result.errors.map((error) => error.message)
    const count = messages.length
    return fail(
      count === 1 ? 'The backup has 1 problem. Nothing was imported.' : `The backup has ${count} problems. Nothing was imported.`,
      messages,
    )
  }

  const { workspace } = result
  return {
    ok: true,
    workspace,
    summary: {
      schemaVersion: SCHEMA_VERSION,
      lastUpdatedAt: workspace.lastUpdatedAt,
      counts: countRecords(workspace),
      total: totalRecords(workspace),
    },
  }
}
