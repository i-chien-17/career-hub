/**
 * Normalization and validation (02 §B2, §B7, §B10, §B12).
 *
 * - normalizeRecord: shapes input into a full record (known fields only,
 *   strings trimmed, empty → null, missing → defaults).
 * - validateRecord: field + cross-field + reference checks for one record (B12.1).
 * - validateWorkspace: whole-workspace checks for load/import (B12.2), with
 *   located error messages.
 */
import { isValidDateString, isValidIsoTimestamp, isValidTimeString, compareDateStrings } from '../utils/date.js'
import { isSafeHttpUrl } from '../utils/url.js'
import {
  COLLECTIONS,
  FIELD_DEFINITIONS,
  EVALUATION_DIMENSIONS,
  REFERENCES,
  REVIEW_INTERVIEW_ONLY_FIELDS,
  REVIEW_WORK_ONLY_FIELDS,
  SCHEMA_VERSION,
  SYSTEM_FIELDS,
  createDefaultSettings,
  defaultValueFor,
} from './schema.js'

/* ------------------------------------------------------------------ */
/* Labels for messages                                                 */
/* ------------------------------------------------------------------ */

const LABEL_OVERRIDES = {
  resumeVersionId: 'Resume version',
  opportunityId: 'Related opportunity',
  relatedOpportunityId: 'Related opportunity',
  readStatus: 'Reading status',
  roleDescription: 'Work experience',
  updatedDate: 'Resume last revised',
  relatedInternshipIds: 'Related internships',
  relatedProjectIds: 'Related projects',
  inboxItems: 'Career Inbox items',
  evaluatedAt: 'Evaluated at',
}

/**
 * Labels that differ per collection, matching the form field labels, so an
 * error says "Version name is required." next to the "Version name" field.
 */
const COLLECTION_LABEL_OVERRIDES = {
  calendarEvents: { type: 'Event type' },
  enterpriseEvents: { type: 'Event type', organizer: 'Company or organizer' },
  projects: { name: 'Project name', role: 'Your role' },
  resumeVersions: { name: 'Version name', externalUrl: 'File link' },
  reviews: { publishPlatform: 'Platform', publishUrl: 'Published URL' },
  inboxItems: { url: 'Link' },
}

/** fieldLabel, but using the form's wording for the given collection. */
export function collectionFieldLabel(collection, field) {
  return COLLECTION_LABEL_OVERRIDES[collection]?.[field] ?? fieldLabel(field)
}

/** "jobUrl" → "Job URL", "startDate" → "Start date". */
export function fieldLabel(field) {
  if (LABEL_OVERRIDES[field]) return LABEL_OVERRIDES[field]
  const words = field
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/\burl\b/g, 'URL')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/* ------------------------------------------------------------------ */
/* Normalization                                                       */
/* ------------------------------------------------------------------ */

function normalizeValue(definition, raw) {
  if (raw === undefined) return defaultValueFor(definition)

  switch (definition.kind) {
    case 'list':
      if (raw === null) return []
      if (!Array.isArray(raw)) return raw // left for validation to reject
      return raw
        .map((item) => (typeof item === 'string' ? item.trim() : item))
        .filter((item) => item !== '')
    case 'refList': {
      if (raw === null) return []
      if (!Array.isArray(raw)) return raw // left for validation to reject
      const items = raw.map((item) => (typeof item === 'string' ? item.trim() : item)).filter((item) => item !== '')
      return [...new Set(items)]
    }
    case 'bool':
      return raw === null ? defaultValueFor(definition) : raw
    case 'int':
      if (raw === null || raw === '') return null
      if (typeof raw === 'string' && /^\s*-?\d+\s*$/.test(raw)) return Number(raw)
      return raw
    case 'enum':
      if (raw === null || raw === '') return defaultValueFor(definition)
      return typeof raw === 'string' ? raw.trim() : raw
    default: {
      // text, date, time, url, ref
      if (raw === null) return null
      if (typeof raw !== 'string') return raw
      const trimmed = raw.trim()
      return trimmed === '' ? null : trimmed
    }
  }
}

/**
 * @param {string} collection
 * @param {object} input
 * @param {{ clearInapplicable?: boolean }} [options]
 *   clearInapplicable: reset review fields that do not apply to its type
 *   (used when saving forms; import validation rejects them instead).
 * @returns {object} record with system fields (if present) and every schema field
 */
export function normalizeRecord(collection, input, { clearInapplicable = false } = {}) {
  const definitions = FIELD_DEFINITIONS[collection]
  const record = {}
  for (const field of SYSTEM_FIELDS) {
    if (input?.[field] !== undefined) record[field] = input[field]
  }
  for (const [field, definition] of Object.entries(definitions)) {
    record[field] = normalizeValue(definition, input?.[field])
  }

  if (clearInapplicable && collection === 'reviews') {
    const cleared = record.type === 'work' ? REVIEW_INTERVIEW_ONLY_FIELDS : REVIEW_WORK_ONLY_FIELDS
    for (const field of cleared) record[field] = defaultValueFor(definitions[field])
  }
  if (clearInapplicable && (collection === 'calendarEvents' || collection === 'enterpriseEvents') && record.allDay === true) {
    record.startTime = null
    record.endTime = null
  }
  return record
}

/* ------------------------------------------------------------------ */
/* Record validation                                                   */
/* ------------------------------------------------------------------ */

function checkField(collection, field, definition, value) {
  const label = collectionFieldLabel(collection, field)
  const isEmpty = value === null || value === undefined || (Array.isArray(value) && value.length === 0)

  if (definition.required && isEmpty) return `${label} is required.`
  if (value === null) {
    return ['bool', 'list', 'refList'].includes(definition.kind) ? `${label} has an invalid value.` : null
  }

  switch (definition.kind) {
    case 'text':
      return typeof value === 'string' ? null : `${label} must be text.`
    case 'enum':
      return definition.values.includes(value) ? null : `${label} has an unsupported value "${value}".`
    case 'date':
      return isValidDateString(value) ? null : `${label} must be a valid date (YYYY-MM-DD).`
    case 'time':
      return isValidTimeString(value) ? null : `${label} must be a valid time (HH:mm).`
    case 'url':
      return isSafeHttpUrl(value) ? null : `${label} must be a full http:// or https:// URL.`
    case 'list':
      return Array.isArray(value) && value.every((item) => typeof item === 'string')
        ? null
        : `${label} must be a list of text items.`
    case 'bool':
      return typeof value === 'boolean' ? null : `${label} must be true or false.`
    case 'int':
      if (definition.max !== undefined) {
        return Number.isInteger(value) && value >= definition.min && value <= definition.max
          ? null
          : `${label} must be a whole number from ${definition.min} to ${definition.max}.`
      }
      return Number.isInteger(value) && value >= definition.min
        ? null
        : `${label} must be a whole number of at least ${definition.min}.`
    case 'ref':
      return typeof value === 'string' && value.length > 0 ? null : `${label} has an invalid reference.`
    case 'refList':
      return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.length > 0)
        ? null
        : `${label} must be a list of record IDs.`
    case 'timestamp':
      return isValidIsoTimestamp(value) ? null : `${label} must be an ISO timestamp.`
    default:
      return null
  }
}

function crossFieldErrors(collection, record) {
  const errors = []
  const add = (field, message) => errors.push({ field, message })

  if (['internships', 'projects', 'calendarEvents', 'enterpriseEvents'].includes(collection)) {
    const { startDate, endDate } = record
    if (isValidDateString(startDate) && isValidDateString(endDate) && compareDateStrings(endDate, startDate) < 0) {
      add('endDate', 'End date cannot be earlier than start date.')
    }
  }

  // Same time rules for both event collections.
  if (collection === 'calendarEvents' || collection === 'enterpriseEvents') {
    if (record.allDay === true) {
      if (record.startTime !== null) add('startTime', 'All-day events cannot have a start time.')
      if (record.endTime !== null) add('endTime', 'All-day events cannot have an end time.')
    } else if (record.allDay === false) {
      if (record.startTime === null) add('startTime', 'Start time is required when the event is not all-day.')
      const endsSameDay = record.endDate === null || record.endDate === record.startDate
      if (
        endsSameDay &&
        isValidTimeString(record.startTime) &&
        isValidTimeString(record.endTime) &&
        compareDateStrings(record.endTime, record.startTime) < 0
      ) {
        add('endTime', 'End time cannot be earlier than start time on the same day.')
      }
    }
  }

  if (collection === 'reviews') {
    const definitions = FIELD_DEFINITIONS.reviews
    const notApplicable = record.type === 'work' ? REVIEW_INTERVIEW_ONLY_FIELDS : record.type === 'interview' ? REVIEW_WORK_ONLY_FIELDS : []
    const typeLabel = record.type === 'work' ? 'work reviews' : 'interview reviews'
    for (const field of notApplicable) {
      const empty = JSON.stringify(record[field]) === JSON.stringify(defaultValueFor(definitions[field]))
      if (!empty) add(field, `${collectionFieldLabel(collection, field)} does not apply to ${typeLabel}.`)
    }
  }

  return errors
}

/**
 * Validates one normalized record (02 §B12.1).
 * @param {string} collection
 * @param {object} record
 * @param {{ workspace?: object, requireSystemFields?: boolean }} [options]
 *   workspace: when given, references must point to existing records.
 * @returns {{ field: string, message: string }[]}
 */
export function validateRecord(collection, record, { workspace, requireSystemFields = false } = {}) {
  const errors = []
  const definitions = FIELD_DEFINITIONS[collection]

  if (requireSystemFields) {
    if (typeof record.id !== 'string' || record.id.trim() === '') errors.push({ field: 'id', message: 'ID is missing.' })
    for (const field of ['createdAt', 'updatedAt']) {
      if (!isValidIsoTimestamp(record[field])) {
        errors.push({ field, message: `${fieldLabel(field)} must be an ISO timestamp.` })
      }
    }
  }

  for (const [field, definition] of Object.entries(definitions)) {
    const message = checkField(collection, field, definition, record[field])
    if (message) errors.push({ field, message })
  }

  errors.push(...crossFieldErrors(collection, record))

  if (workspace) {
    for (const reference of REFERENCES.filter((r) => r.from === collection)) {
      const targets = new Set((workspace[reference.to] ?? []).map((item) => item.id))
      if (danglingTargets(reference, record).some((target) => !targets.has(target))) {
        errors.push({
          field: reference.field,
          message: `${fieldLabel(reference.field)}: no ${singular(reference.to)} with this ID.`,
        })
      }
    }
  }

  return errors
}

/** IDs a record points to through `reference` (well-formed values only). */
function danglingTargets(reference, record) {
  const value = record?.[reference.field]
  if (reference.many) return Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item) : []
  return typeof value === 'string' && value ? [value] : []
}

function singular(collection) {
  return {
    opportunities: 'opportunity',
    resumeVersions: 'resume version',
    internships: 'internship',
    projects: 'project',
  }[collection] ?? collection
}

/* ------------------------------------------------------------------ */
/* Workspace settings (V0.2, D2, D11)                                  */
/* ------------------------------------------------------------------ */

/**
 * Evaluation weights: every dimension present, whole numbers 0–100, sum 100
 * (so at least one is above 0). Unknown keys are reported.
 * @returns {{ field: string, message: string }[]} field = dimension key, or 'total'
 */
export function validateEvaluationWeights(weights) {
  if (!isPlainObject(weights)) return [{ field: 'total', message: 'Evaluation weights are missing or invalid.' }]
  const errors = []
  const keys = EVALUATION_DIMENSIONS.map((dimension) => dimension.key)
  for (const { key, label } of EVALUATION_DIMENSIONS) {
    const value = weights[key]
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      errors.push({ field: key, message: `${label} weight must be a whole number from 0 to 100.` })
    }
  }
  for (const key of Object.keys(weights)) {
    if (!keys.includes(key)) errors.push({ field: key, message: `Unknown evaluation weight "${key}".` })
  }
  if (!errors.length) {
    const total = keys.reduce((sum, key) => sum + weights[key], 0)
    if (total !== 100) errors.push({ field: 'total', message: `Weights must add up to 100% (currently ${total}%).` })
  }
  return errors
}

/**
 * Validates the workspace `settings` object. Missing settings or a missing
 * weights object fall back to defaults; present but invalid values are errors.
 * @returns {{ settings: object, errors: { field: string, message: string }[] }}
 */
export function validateSettings(raw) {
  const defaults = createDefaultSettings()
  if (raw === undefined || raw === null) return { settings: defaults, errors: [] }
  if (!isPlainObject(raw)) return { settings: defaults, errors: [{ field: 'settings', message: 'Settings must be an object.' }] }

  const weights = raw.opportunityEvaluationWeights
  if (weights === undefined) return { settings: defaults, errors: [] }
  const errors = validateEvaluationWeights(weights).map(({ field, message }) => ({
    field: `opportunityEvaluationWeights.${field}`,
    message,
  }))
  return {
    settings: errors.length ? defaults : { opportunityEvaluationWeights: { ...weights } },
    errors,
  }
}

/** { field: message } map for forms (first message per field). */
export function errorsByField(errors) {
  const map = {}
  for (const { field, message } of errors) if (!map[field]) map[field] = message
  return map
}

/* ------------------------------------------------------------------ */
/* Workspace validation (02 §B12.2)                                    */
/* ------------------------------------------------------------------ */

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * Validates a parsed workspace object without writing anything.
 * Missing optional fields are filled with defaults; unknown fields are dropped.
 *
 * @param {unknown} data
 * @returns {{ ok: boolean, errors: WorkspaceError[], workspace: object | null }}
 *
 * @typedef {{ code: string, message: string, path?: string, id?: string, field?: string }} WorkspaceError
 *   code: invalid_root | unsupported_version | missing_collection | invalid_record
 *         | invalid_field | duplicate_id | dangling_reference
 */
export function validateWorkspace(data) {
  const errors = []

  if (!isPlainObject(data)) {
    return fail({ code: 'invalid_root', message: 'The data is not a Career Hub workspace object.' })
  }
  if (data.schemaVersion !== SCHEMA_VERSION) {
    return fail({
      code: 'unsupported_version',
      message: `Unsupported schema version: ${JSON.stringify(data.schemaVersion)} (this app supports ${SCHEMA_VERSION}).`,
    })
  }
  if (data.lastUpdatedAt !== undefined && data.lastUpdatedAt !== null && !isValidIsoTimestamp(data.lastUpdatedAt)) {
    errors.push({ code: 'invalid_field', path: 'lastUpdatedAt', message: 'lastUpdatedAt must be an ISO timestamp or null.' })
  }

  const settings = validateSettings(data.settings)
  for (const { field, message } of settings.errors) {
    errors.push({ code: 'invalid_field', path: 'settings', field, message: `settings · ${field}: ${message}` })
  }

  const workspace = { schemaVersion: SCHEMA_VERSION, lastUpdatedAt: data.lastUpdatedAt ?? null, settings: settings.settings }

  for (const collection of COLLECTIONS) {
    if (!Array.isArray(data[collection])) {
      errors.push({ code: 'missing_collection', path: collection, message: `"${collection}" is missing or is not a list.` })
      workspace[collection] = []
      continue
    }

    const seenIds = new Set()
    workspace[collection] = data[collection].map((raw, index) => {
      const path = `${collection}[${index}]`
      if (!isPlainObject(raw)) {
        errors.push({ code: 'invalid_record', path, message: `${path} is not a record object.` })
        return null
      }
      const record = normalizeRecord(collection, raw)
      const id = typeof record.id === 'string' ? record.id : undefined

      for (const { field, message } of validateRecord(collection, record, { requireSystemFields: true })) {
        errors.push({ code: 'invalid_field', path, id, field, message: `${locate(path, id)} · ${field}: ${message}` })
      }
      if (id) {
        if (seenIds.has(id)) {
          errors.push({ code: 'duplicate_id', path, id, field: 'id', message: `${locate(path, id)} · id: duplicate ID in ${collection}.` })
        }
        seenIds.add(id)
      }
      return record
    })
  }

  // References are checked once every collection is known (B12.2 step 6).
  for (const reference of REFERENCES) {
    const { from, field, to } = reference
    const targets = new Set((workspace[to] ?? []).filter(Boolean).map((record) => record.id))
    workspace[from].forEach((record, index) => {
      if (!record) return
      if (danglingTargets(reference, record).some((target) => !targets.has(target))) {
        const path = `${from}[${index}]`
        errors.push({
          code: 'dangling_reference',
          path,
          id: record.id,
          field,
          message: `${locate(path, record.id)} · ${field}: no ${singular(to)} with this ID.`,
        })
      }
    })
  }

  return errors.length ? { ok: false, errors, workspace: null } : { ok: true, errors: [], workspace }

  function fail(error) {
    return { ok: false, errors: [error], workspace: null }
  }
}

function locate(path, id) {
  return id ? `${path} (id: ${id.length > 8 ? `${id.slice(0, 8)}…` : id})` : path
}
