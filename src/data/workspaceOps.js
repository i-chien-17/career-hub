/**
 * Pure workspace operations. Inputs are never mutated; every function
 * returns a new workspace object when something changes.
 *
 * updatedAt rule (02 §B2): set only for the user's deliberate change to that
 * record. Reference cleanup on delete is a system action and never touches
 * the referencing records' updatedAt. Reordering (V0.3, D16) only changes
 * sortOrder and never touches updatedAt either.
 */
import { createId as defaultCreateId } from '../utils/id.js'
import { nextCompletedAt, nextEvaluatedAt } from './evaluation.js'
import { EVALUATION_DIMENSIONS, FIELD_DEFINITIONS, REFERENCES, SORTED_COLLECTIONS, referencesId } from './schema.js'
import { validateEvaluationWeights, validateFavoriteQuestionKeys, normalizeRecord, validateRecord } from './validators.js'
import { t } from '../i18n/index.js'
import { isBuiltinQuestionKey } from '../config/coffeeChatQuestions.js'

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
 * opportunities.evaluatedAt and roadmapActions.completedAt (V0.4) follow the
 * rules in evaluation.js.
 * Other system fields keep the stored value.
 */
function withSystemFields(collection, fields, existing, now) {
  const next = { ...fields }
  for (const field of systemFieldsOf(collection)) next[field] = existing?.[field] ?? null
  if (collection === 'opportunities') next.evaluatedAt = nextEvaluatedAt(existing, next, now)
  if (collection === 'roadmapActions') next.completedAt = nextCompletedAt(existing, next, now)
  return next
}

/* ------------------------------------------------------------------ */
/* Sort order within a parent (V0.3: Roadmap milestones and actions)   */
/* ------------------------------------------------------------------ */

/**
 * Records of a sorted collection under one parent, in display order:
 * sortOrder, then createdAt, then id (a stable order even for ties).
 */
export function sortedSiblings(workspace, collection, parentId) {
  const parentField = SORTED_COLLECTIONS[collection]
  return workspace[collection]
    .filter((record) => record[parentField] === parentId)
    .sort(
      (a, b) =>
        (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity) ||
        String(a.createdAt).localeCompare(String(b.createdAt)) ||
        String(a.id).localeCompare(String(b.id)),
    )
}

/** sortOrder that puts a new record last under `parentId`. */
function nextSortOrder(workspace, collection, parentId) {
  const orders = sortedSiblings(workspace, collection, parentId)
    .map((record) => record.sortOrder)
    .filter(Number.isInteger)
  return orders.length ? Math.max(...orders) + 1 : 0
}

/**
 * sortOrder is managed here, not by forms: a new record goes last under its
 * parent; on update it is kept, unless the record moved to another parent
 * (then it goes last there).
 */
function withSortOrder(workspace, collection, fields, existing) {
  const parentField = SORTED_COLLECTIONS[collection]
  if (!parentField) return fields
  const parentId = fields[parentField]
  const sameParent = existing && existing[parentField] === parentId
  return {
    ...fields,
    sortOrder: sameParent ? existing.sortOrder : nextSortOrder(workspace, collection, parentId),
  }
}

/**
 * Moves a record one place up or down among its siblings (07 §3.3, D16).
 * Siblings are renumbered 0…n-1 in the new order; only sortOrder changes —
 * no record's updatedAt is touched.
 * @param {'up' | 'down'} direction
 * @returns {{ ok: true, workspace: object, changed: boolean } | { ok: false, notFound: true }}
 */
export function moveRecord(workspace, collection, id, direction) {
  const parentField = SORTED_COLLECTIONS[collection]
  const record = parentField && workspace[collection].find((item) => item.id === id)
  if (!record) return { ok: false, notFound: true }

  const siblings = sortedSiblings(workspace, collection, record[parentField])
  const from = siblings.findIndex((item) => item.id === id)
  const to = direction === 'up' ? from - 1 : direction === 'down' ? from + 1 : from
  if (to < 0 || to >= siblings.length || to === from) return { ok: true, workspace, changed: false }

  const order = [...siblings]
  ;[order[from], order[to]] = [order[to], order[from]]
  const newOrder = new Map(order.map((item, index) => [item.id, index]))
  return {
    ok: true,
    changed: true,
    workspace: {
      ...workspace,
      [collection]: workspace[collection].map((item) =>
        newOrder.has(item.id) && newOrder.get(item.id) !== item.sortOrder ? { ...item, sortOrder: newOrder.get(item.id) } : item,
      ),
    },
  }
}

/* ------------------------------------------------------------------ */
/* Create / update / delete                                            */
/* ------------------------------------------------------------------ */

/**
 * @returns {{ ok: true, workspace: object, record: object } | { ok: false, errors: {field,message}[] }}
 */
export function createRecord(workspace, collection, input, { now = new Date(), createId = defaultCreateId } = {}) {
  const fields = withSortOrder(
    workspace,
    collection,
    withSystemFields(collection, normalizeRecord(collection, stripSystemFields(collection, input), { clearInapplicable: true }), null, now),
    null,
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
 * Creates several records at once, all or nothing (V0.4 §4.6.7, D6). Every
 * record is prepared and validated in memory, in order, on top of the ones
 * before it (ids, timestamps, sortOrder after the existing siblings, parent
 * ids). Nothing is returned unless all of them pass, so the caller writes the
 * whole workspace once; there is no per-record write and no undo by deletion.
 *
 * items: [{ key?, collection, input, parents?: { [field]: key } }] — `parents`
 *   fills a reference field with the id of an earlier item in the batch
 *   (e.g. a new action under a new milestone).
 * @returns {{ ok: true, workspace: object, records: object[] }
 *          | { ok: false, index: number, errors: {field,message}[] }}
 *   On failure `workspace` is not returned; the input workspace is unchanged.
 */
export function createRecords(workspace, items, { now = new Date(), createId = defaultCreateId } = {}) {
  let current = workspace
  const created = new Map()
  const records = []
  for (const [index, item] of items.entries()) {
    const input = { ...item.input }
    for (const [field, key] of Object.entries(item.parents ?? {})) {
      if (!created.has(key)) return { ok: false, index, errors: [{ field, code: 'unknownParent', message: t('workspaceToast.recordGone') }] }
      input[field] = created.get(key)
    }
    const result = createRecord(current, item.collection, input, { now, createId })
    if (!result.ok) return { ok: false, index, errors: result.errors }
    current = result.workspace
    records.push(result.record)
    if (item.key !== undefined) created.set(item.key, result.record.id)
  }
  return { ok: true, workspace: current, records }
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

  const fields = withSortOrder(
    workspace,
    collection,
    withSystemFields(
      collection,
      normalizeRecord(
        collection,
        { ...stripSystemFields(collection, existing), ...stripSystemFields(collection, changes) },
        { clearInapplicable: true },
      ),
      existing,
      now,
    ),
    existing,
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
 * Records that will keep existing but lose their link when (collection, id) is
 * deleted, grouped by referencing collection/field. Records deleted with it
 * through cascade references are not included (see countCascade).
 * @returns {{ collection: string, field: string, count: number }[]}
 */
export function countReferences(workspace, collection, id) {
  const doomed = collectDeletion(workspace, collection, id)
  return REFERENCES.filter((reference) => doomed.has(reference.to))
    .map((reference) => ({
      collection: reference.from,
      field: reference.field,
      count: workspace[reference.from].filter(
        (record) =>
          !isDoomed(doomed, reference.from, record.id) &&
          [...doomed.get(reference.to)].some((target) => referencesId(reference, record, target)),
      ).length,
    }))
    .filter((entry) => entry.count > 0)
}

/**
 * Every record removed when (collection, id) is deleted: the record itself
 * plus, through `onDelete: 'cascade'` references, the records under it —
 * recursively (Goal → Milestones → Actions, 07 §3.3).
 * @returns {Map<string, Set<string>>} collection → ids
 */
function collectDeletion(workspace, collection, id) {
  const doomed = new Map()
  const queue = [[collection, id]]
  while (queue.length) {
    const [currentCollection, currentId] = queue.shift()
    if (!doomed.has(currentCollection)) doomed.set(currentCollection, new Set())
    if (doomed.get(currentCollection).has(currentId)) continue
    doomed.get(currentCollection).add(currentId)
    for (const reference of REFERENCES.filter((r) => r.to === currentCollection && r.onDelete === 'cascade')) {
      for (const record of workspace[reference.from]) {
        if (referencesId(reference, record, currentId)) queue.push([reference.from, record.id])
      }
    }
  }
  return doomed
}

const isDoomed = (doomed, collection, id) => doomed.get(collection)?.has(id) ?? false

/**
 * Records that will be deleted together with (collection, id) through
 * cascade references, per collection (the record itself not included).
 * @returns {{ collection: string, count: number }[]}
 */
export function countCascade(workspace, collection, id) {
  if (!workspace[collection].some((record) => record.id === id)) return []
  const doomed = collectDeletion(workspace, collection, id)
  return [...doomed.entries()]
    .map(([name, ids]) => ({ collection: name, count: name === collection ? ids.size - 1 : ids.size }))
    .filter((entry) => entry.count > 0)
}

/**
 * Deletes a record (02 §B11, V0.3 cascade):
 * - records under it through cascade references are deleted too, in the same write;
 * - every other reference to a deleted record is cleared: single references
 *   become null; the ID is removed from reference lists. Those records are
 *   kept and their updatedAt is not changed.
 * @returns {{ ok: true, workspace: object, cleared: {collection, field, count}[], deleted: {collection, count}[] }
 *          | { ok: false, notFound: true }}
 *   cleared: references cleared on records that are kept;
 *   deleted: records deleted with it (the record itself not included).
 */
export function deleteRecord(workspace, collection, id) {
  if (!workspace[collection].some((record) => record.id === id)) return { ok: false, notFound: true }

  const doomed = collectDeletion(workspace, collection, id)
  const deleted = countCascade(workspace, collection, id)

  const next = { ...workspace }
  for (const [name, ids] of doomed) next[name] = next[name].filter((record) => !ids.has(record.id))

  const clearedCounts = new Map()
  for (const reference of REFERENCES.filter((r) => doomed.has(r.to))) {
    const { from, field, many, to } = reference
    const targets = doomed.get(to)
    next[from] = next[from].map((record) => {
      const value = record[field]
      const hits = many ? Array.isArray(value) && value.some((item) => targets.has(item)) : targets.has(value)
      if (!hits) return record
      const key = `${from}.${field}`
      clearedCounts.set(key, { collection: from, field, count: (clearedCounts.get(key)?.count ?? 0) + 1 })
      return { ...record, [field]: many ? value.filter((item) => !targets.has(item)) : null }
    })
  }
  // Same order and shape as countReferences for a single record.
  const cleared = REFERENCES.filter((r) => doomed.has(r.to) && clearedCounts.has(`${r.from}.${r.field}`)).map(
    (r) => clearedCounts.get(`${r.from}.${r.field}`),
  )
  return { ok: true, workspace: next, cleared, deleted }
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

/**
 * Marks a built-in Coffee Chat question as favourite or not (V0.3, D15).
 * Stored in settings.favoriteBuiltinQuestionKeys; no record changes.
 * @returns {{ ok: true, workspace: object, changed: boolean } | { ok: false, errors: {field,message}[] }}
 */
export function setBuiltinQuestionFavorite(workspace, key, favorite) {
  if (favorite && !isBuiltinQuestionKey(key)) {
    return { ok: false, errors: [{ field: 'favoriteBuiltinQuestionKeys', message: t('validation.favoritesInvalid') }] }
  }
  const current = workspace.settings?.favoriteBuiltinQuestionKeys ?? []
  const has = current.includes(key)
  if (has === Boolean(favorite)) return { ok: true, workspace, changed: false }
  const next = favorite ? [...current, key] : current.filter((item) => item !== key)
  const { errors } = validateFavoriteQuestionKeys(next)
  if (errors.length) return { ok: false, errors }
  return {
    ok: true,
    changed: true,
    workspace: { ...workspace, settings: { ...workspace.settings, favoriteBuiltinQuestionKeys: next } },
  }
}

/** Sets lastUpdatedAt; called by the provider right before a successful write. */
export function stampWorkspace(workspace, now = new Date()) {
  return { ...workspace, lastUpdatedAt: now.toISOString() }
}
