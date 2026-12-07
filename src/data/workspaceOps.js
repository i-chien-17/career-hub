/**
 * Pure workspace operations. Inputs are never mutated; every function
 * returns a new workspace object when something changes.
 *
 * updatedAt rule (02 §B2): set only for the user's deliberate change to that
 * record. Reference cleanup on delete is a system action and never touches
 * the referencing records' updatedAt.
 */
import { createId as defaultCreateId } from '../utils/id.js'
import { FIELD_DEFINITIONS, REFERENCES } from './schema.js'
import { normalizeRecord, validateRecord } from './validators.js'

const fieldsOf = (collection) => Object.keys(FIELD_DEFINITIONS[collection])

function sameFieldValues(collection, a, b) {
  return fieldsOf(collection).every((field) => JSON.stringify(a[field]) === JSON.stringify(b[field]))
}

function stripSystemFields(input) {
  const rest = { ...input }
  delete rest.id
  delete rest.createdAt
  delete rest.updatedAt
  return rest
}

/**
 * @returns {{ ok: true, workspace: object, record: object } | { ok: false, errors: {field,message}[] }}
 */
export function createRecord(workspace, collection, input, { now = new Date(), createId = defaultCreateId } = {}) {
  const fields = normalizeRecord(collection, stripSystemFields(input), { clearInapplicable: true })

  const existingIds = new Set(workspace[collection].map((record) => record.id))
  let id = createId()
  while (existingIds.has(id)) id = createId()

  const timestamp = now.toISOString()
  const record = { id, createdAt: timestamp, updatedAt: timestamp, ...fields }

  const errors = validateRecord(collection, record, { workspace })
  if (errors.length) return { ok: false, errors }

  return {
    ok: true,
    record,
    workspace: { ...workspace, [collection]: [...workspace[collection], record] },
  }
}

/**
 * Applies `changes` to the record with `id`. When nothing actually changes,
 * returns the same workspace with `changed: false` and keeps updatedAt.
 * @returns {{ ok: true, workspace: object, record: object, changed: boolean }
 *          | { ok: false, errors: {field,message}[], notFound?: boolean }}
 */
export function updateRecord(workspace, collection, id, changes, { now = new Date() } = {}) {
  const existing = workspace[collection].find((record) => record.id === id)
  if (!existing) {
    return { ok: false, notFound: true, errors: [{ field: 'id', message: 'This record no longer exists.' }] }
  }

  const fields = normalizeRecord(collection, { ...stripSystemFields(existing), ...stripSystemFields(changes) }, { clearInapplicable: true })
  if (sameFieldValues(collection, existing, fields)) {
    return { ok: true, workspace, record: existing, changed: false }
  }

  const record = { id: existing.id, createdAt: existing.createdAt, updatedAt: now.toISOString(), ...fields }
  const errors = validateRecord(collection, record, { workspace })
  if (errors.length) return { ok: false, errors }

  return {
    ok: true,
    changed: true,
    record,
    workspace: {
      ...workspace,
      [collection]: workspace[collection].map((item) => (item.id === id ? record : item)),
    },
  }
}

/**
 * Records that reference (collection, id), grouped by referencing collection/field.
 * @returns {{ collection: string, field: string, count: number }[]}
 */
export function countReferences(workspace, collection, id) {
  return REFERENCES.filter((reference) => reference.to === collection)
    .map(({ from, field }) => ({
      collection: from,
      field,
      count: workspace[from].filter((record) => record[field] === id).length,
    }))
    .filter((entry) => entry.count > 0)
}

/**
 * Deletes a record and sets every reference to it to null (02 §B11).
 * Referencing records are kept and their updatedAt is not changed.
 * @returns {{ ok: true, workspace: object, cleared: {collection, field, count}[] } | { ok: false, notFound: true }}
 */
export function deleteRecord(workspace, collection, id) {
  if (!workspace[collection].some((record) => record.id === id)) return { ok: false, notFound: true }

  const cleared = countReferences(workspace, collection, id)
  const next = { ...workspace, [collection]: workspace[collection].filter((record) => record.id !== id) }

  for (const { collection: from, field } of cleared) {
    next[from] = next[from].map((record) => (record[field] === id ? { ...record, [field]: null } : record))
  }
  return { ok: true, workspace: next, cleared }
}

/** Sets lastUpdatedAt; called by the provider right before a successful write. */
export function stampWorkspace(workspace, now = new Date()) {
  return { ...workspace, lastUpdatedAt: now.toISOString() }
}
