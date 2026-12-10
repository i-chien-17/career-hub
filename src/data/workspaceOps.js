/**
 * Pure workspace operations. Inputs are never mutated; every function
 * returns a new workspace object when something changes.
 *
 * updatedAt rule (02 §B2): set only for the user's deliberate change to that
 * record. Reference cleanup on delete is a system action and never touches
 * the referencing records' updatedAt.
 */
import { createId as defaultCreateId } from '../utils/id.js'
import { nextEvaluatedAt } from './evaluation.js'
import { EVALUATION_DIMENSIONS, FIELD_DEFINITIONS, REFERENCES, referencesId } from './schema.js'
import { validateEvaluationWeights, normalizeRecord, validateRecord } from './validators.js'
import { t } from '../i18n/index.js'

const fieldsOf = (collection) => Object.keys(FIELD_DEFINITIONS[collection])
const systemFieldsOf = (collection) =>
  Object.entries(FIELD_DEFINITIONS[collection])
    .filter(([, definition]) => definition.system)
    .map(([field]) => field)

function sameFieldValues(collection, a, b) {
  return fieldsOf(collection).every((field) => JSON.stringify(a[field]) === JSON.stringify(b[field]))
}

/** Removes id/createdAt/updatedAt and schema fields marked `system` from user input. */
function stripSystemFields(collection, input) {
  const rest = { ...input }
  delete rest.id
  delete rest.createdAt
  delete rest.updatedAt
  for (const field of systemFieldsOf(collection)) delete rest[field]
  return rest
}

/**
 * Fills system-managed fields of normalized `fields` (V0.2):
 * opportunities.evaluatedAt follows the evaluation rules in evaluation.js.
 * Other system fields keep the stored value.
 */
function withSystemFields(collection, fields, existing, now) {
  const next = { ...fields }
  for (const field of systemFieldsOf(collection)) next[field] = existing?.[field] ?? null
  if (collection === 'opportunities') next.evaluatedAt = nextEvaluatedAt(existing, next, now)
  return next
}

/**
 * @returns {{ ok: true, workspace: object, record: object } | { ok: false, errors: {field,message}[] }}
 */
export function createRecord(workspace, collection, input, { now = new Date(), createId = defaultCreateId } = {}) {
  const fields = withSystemFields(
    collection,
    normalizeRecord(collection, stripSystemFields(collection, input), { clearInapplicable: true }),
    null,
    now,
  )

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
    return { ok: false, notFound: true, errors: [{ field: 'id', message: t('workspaceToast.recordGone') }] }
  }

  const fields = withSystemFields(
    collection,
    normalizeRecord(
      collection,
      { ...stripSystemFields(collection, existing), ...stripSystemFields(collection, changes) },
      { clearInapplicable: true },
    ),
    existing,
    now,
  )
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
    .map((reference) => ({
      collection: reference.from,
      field: reference.field,
      count: workspace[reference.from].filter((record) => referencesId(reference, record, id)).length,
    }))
    .filter((entry) => entry.count > 0)
}

/**
 * Deletes a record and clears every reference to it (02 §B11): single
 * references become null; the ID is removed from reference lists.
 * Referencing records are kept and their updatedAt is not changed.
 * @returns {{ ok: true, workspace: object, cleared: {collection, field, count}[] } | { ok: false, notFound: true }}
 */
export function deleteRecord(workspace, collection, id) {
  if (!workspace[collection].some((record) => record.id === id)) return { ok: false, notFound: true }

  const cleared = countReferences(workspace, collection, id)
  const next = { ...workspace, [collection]: workspace[collection].filter((record) => record.id !== id) }

  for (const reference of REFERENCES.filter((r) => r.to === collection)) {
    const { from, field, many } = reference
    next[from] = next[from].map((record) => {
      if (!referencesId(reference, record, id)) return record
      return { ...record, [field]: many ? record[field].filter((item) => item !== id) : null }
    })
  }
  return { ok: true, workspace: next, cleared }
}

/**
 * Replaces the workspace's evaluation weights (V0.2, D2/D11). Records are not
 * touched; scores are derived from ratings and weights when displayed.
 * @returns {{ ok: true, workspace: object, changed: boolean } | { ok: false, errors: {field,message}[] }}
 */
export function updateEvaluationWeights(workspace, weights) {
  const errors = validateEvaluationWeights(weights)
  if (errors.length) return { ok: false, errors }
  const current = workspace.settings?.opportunityEvaluationWeights
  const next = Object.fromEntries(EVALUATION_DIMENSIONS.map(({ key }) => [key, weights[key]]))
  if (EVALUATION_DIMENSIONS.every(({ key }) => current?.[key] === next[key])) {
    return { ok: true, workspace, changed: false }
  }
  return {
    ok: true,
    changed: true,
    workspace: { ...workspace, settings: { ...workspace.settings, opportunityEvaluationWeights: next } },
  }
}

/** Sets lastUpdatedAt; called by the provider right before a successful write. */
export function stampWorkspace(workspace, now = new Date()) {
  return { ...workspace, lastUpdatedAt: now.toISOString() }
}
