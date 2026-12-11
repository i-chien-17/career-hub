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
import { has, t } from '../i18n/index.js'
import {
  COLLECTIONS,
  FIELD_DEFINITIONS,
  EVALUATION_DIMENSIONS,
  REFERENCES,
  REVIEW_INTERVIEW_ONLY_FIELDS,
  REVIEW_WORK_ONLY_FIELDS,
  SCHEMA_VERSION,
  SYSTEM_FIELDS,
  UNIQUE_FIELDS,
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

/**
 * Field label in the active language, matching the form's wording:
 * fields.<collection>.<field>, then fields.common.<field> from the i18n
 * dictionary, else the English label derived here.
 */
export function collectionFieldLabel(collection, field) {
  if (has(`fields.${collection}.${field}`)) return t(`fields.${collection}.${field}`)
  if (has(`fields.common.${field}`)) return t(`fields.common.${field}`)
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
    case 'objectList':
      if (raw === null) return []
      if (!Array.isArray(raw)) return raw // left for validation to reject
      // Known item fields only (unknown keys dropped); non-objects left for validation.
      return raw.map((item) =>
        isPlainObject(item)
          ? Object.fromEntries(Object.entries(definition.item).map(([key, sub]) => [key, normalizeValue(sub, item[key])]))
          : item,
      )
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

/**
 * One validation problem. `code` and `params` identify it (validation.<code>
 * in the i18n dictionaries); `message` is that text in the active language,
 * so forms, import reports, and the data error screen can show it directly.
 */
function problem(field, code, params = {}) {
  return { field, code, params, message: validationMessage(code, params) }
}

/** Text for a validation code + params in the active language (used by localizeError too). */
export function validationMessage(code, params = {}) {
  const values = { ...params }
  if (params.collection && params.field) values.label = collectionFieldLabel(params.collection, params.field)
  else if (params.dimension) values.label = t(`evaluation.dimensions.${params.dimension}`)
  if (params.target) values.target = t(`validation.referenceTargets.${params.target}`, {}, { fallback: params.target })
  if (params.part && params.partLabels) values.part = t(`${params.partLabels}.${params.part}`, {}, { fallback: params.part })
  return t(`validation.${code}`, values)
}

function checkField(collection, field, definition, value) {
  const fail = (code, extra) => problem(field, code, { collection, field, ...extra })
  const isEmpty = value === null || value === undefined || (Array.isArray(value) && value.length === 0)

  if (definition.required && isEmpty) return fail('required')
  if (value === null) {
    return ['bool', 'list', 'refList', 'objectList'].includes(definition.kind) ? fail('invalidValue') : null
  }

  switch (definition.kind) {
    case 'text':
      return typeof value === 'string' ? null : fail('mustBeText')
    case 'enum':
      return definition.values.includes(value) ? null : fail('unsupportedValue', { value })
    case 'date':
      return isValidDateString(value) ? null : fail('invalidDate')
    case 'time':
      return isValidTimeString(value) ? null : fail('invalidTime')
    case 'url':
      return isSafeHttpUrl(value) ? null : fail('invalidUrl')
    case 'list':
      return Array.isArray(value) && value.every((item) => typeof item === 'string') ? null : fail('mustBeTextList')
    case 'bool':
      return typeof value === 'boolean' ? null : fail('mustBeBoolean')
    case 'int':
      if (definition.max !== undefined) {
        return Number.isInteger(value) && value >= definition.min && value <= definition.max
          ? null
          : fail('intRange', { min: definition.min, max: definition.max })
      }
      return Number.isInteger(value) && value >= definition.min ? null : fail('intMin', { min: definition.min })
    case 'ref':
      return typeof value === 'string' && value.length > 0 ? null : fail('invalidReference')
    case 'refList':
      return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.length > 0)
        ? null
        : fail('mustBeIdList')
    case 'timestamp':
      return isValidIsoTimestamp(value) ? null : fail('mustBeTimestamp')
    case 'objectList':
      return checkObjectList(definition, value, fail)
    default:
      return null
  }
}

/**
 * objectList (V0.3; V0.4 adds checklists, follow-ups, interview questions): every item is an
 * object whose fields match `definition.item`; item ids are unique.
 * Returns the first problem; `index` in messages is 1-based.
 */
function checkObjectList(definition, value, fail) {
  if (!Array.isArray(value)) return fail('mustBeObjectList')
  const partLabels = definition.itemLabels
  const seen = new Set()
  for (const [position, item] of value.entries()) {
    const index = position + 1
    if (!isPlainObject(item)) return fail('itemNotObject', { index })
    for (const [part, sub] of Object.entries(definition.item)) {
      const v = item[part]
      if (v === null || v === undefined) {
        if (sub.required) return fail('itemFieldRequired', { index, part, partLabels })
        continue
      }
      const valid =
        sub.kind === 'int'
          ? Number.isInteger(v) && v >= sub.min
          : sub.kind === 'bool'
            ? typeof v === 'boolean'
            : typeof v === 'string' && v.length > 0
      if (!valid) return fail('itemFieldInvalid', { index, part, partLabels })
    }
    if (seen.has(item.id)) return fail('itemDuplicateId', { index })
    seen.add(item.id)
  }
  return null
}

function crossFieldErrors(collection, record) {
  const errors = []
  const add = (field, code, params = {}) => errors.push(problem(field, code, params))

  if (['internships', 'projects', 'calendarEvents', 'enterpriseEvents'].includes(collection)) {
    const { startDate, endDate } = record
    if (isValidDateString(startDate) && isValidDateString(endDate) && compareDateStrings(endDate, startDate) < 0) {
      add('endDate', 'endDateBeforeStart')
    }
  }

  // Same time rules for both event collections.
  if (collection === 'calendarEvents' || collection === 'enterpriseEvents') {
    if (record.allDay === true) {
      if (record.startTime !== null) add('startTime', 'allDayNoStartTime')
      if (record.endTime !== null) add('endTime', 'allDayNoEndTime')
    } else if (record.allDay === false) {
      if (record.startTime === null) add('startTime', 'startTimeRequired')
      const endsSameDay = record.endDate === null || record.endDate === record.startDate
      if (
        endsSameDay &&
        isValidTimeString(record.startTime) &&
        isValidTimeString(record.endTime) &&
        compareDateStrings(record.endTime, record.startTime) < 0
      ) {
        add('endTime', 'endTimeBeforeStart')
      }
    }
  }

  if (collection === 'reviews') {
    const definitions = FIELD_DEFINITIONS.reviews
    const notApplicable = record.type === 'work' ? REVIEW_INTERVIEW_ONLY_FIELDS : record.type === 'interview' ? REVIEW_WORK_ONLY_FIELDS : []
    const code = record.type === 'work' ? 'notForWorkReviews' : 'notForInterviewReviews'
    for (const field of notApplicable) {
      const empty = JSON.stringify(record[field]) === JSON.stringify(defaultValueFor(definitions[field]))
      if (!empty) add(field, code, { collection, field })
    }
  }

  if (collection === 'weeklyReviews' && isValidDateString(record.weekStart) && !isMonday(record.weekStart)) {
    add('weekStart', 'weekStartNotMonday')
  }

  return errors
}

/** "YYYY-MM-DD" (already valid) falls on a Monday. */
function isMonday(dateString) {
  const [year, month, day] = dateString.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 1
}

/** Another record in `records` already holds this record's value of a unique field (V0.4). */
function duplicateOf(collection, field, record, records) {
  const value = record?.[field]
  if (value === null || value === undefined) return false
  return records.some((other) => other && other.id !== record.id && other[field] === value)
}

/**
 * Validates one normalized record (02 §B12.1).
 * @param {string} collection
 * @param {object} record
 * @param {{ workspace?: object, requireSystemFields?: boolean }} [options]
 *   workspace: when given, references must point to existing records.
 * @returns {{ field: string, code: string, params: object, message: string }[]}
 */
export function validateRecord(collection, record, { workspace, requireSystemFields = false } = {}) {
  const errors = []
  const definitions = FIELD_DEFINITIONS[collection]

  if (requireSystemFields) {
    if (typeof record.id !== 'string' || record.id.trim() === '') errors.push(problem('id', 'idMissing'))
    for (const field of ['createdAt', 'updatedAt']) {
      if (!isValidIsoTimestamp(record[field])) errors.push(problem(field, 'mustBeTimestamp', { collection, field }))
    }
  }

  for (const [field, definition] of Object.entries(definitions)) {
    const error = checkField(collection, field, definition, record[field])
    if (error) errors.push(error)
  }

  errors.push(...crossFieldErrors(collection, record))

  if (workspace) {
    for (const field of UNIQUE_FIELDS[collection] ?? []) {
      if (duplicateOf(collection, field, record, workspace[collection] ?? [])) {
        errors.push(problem(field, 'duplicateValue', { collection, field }))
      }
    }
    for (const reference of REFERENCES.filter((r) => r.from === collection)) {
      const targets = new Set((workspace[reference.to] ?? []).map((item) => item.id))
      if (danglingTargets(reference, record).some((target) => !targets.has(target))) {
        errors.push(problem(reference.field, 'danglingReference', { collection, field: reference.field, target: reference.to }))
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

/* ------------------------------------------------------------------ */
/* Workspace settings (V0.2, D2, D11)                                  */
/* ------------------------------------------------------------------ */

/**
 * Evaluation weights: every dimension present, whole numbers 0–100, sum 100
 * (so at least one is above 0). Unknown keys are reported.
 * @returns {{ field: string, message: string }[]} field = dimension key, or 'total'
 */
export function validateEvaluationWeights(weights) {
  if (!isPlainObject(weights)) return [problem('total', 'weightsInvalid')]
  const errors = []
  const keys = EVALUATION_DIMENSIONS.map((dimension) => dimension.key)
  for (const { key } of EVALUATION_DIMENSIONS) {
    const value = weights[key]
    if (!Number.isInteger(value) || value < 0 || value > 100) errors.push(problem(key, 'weightRange', { dimension: key }))
  }
  for (const key of Object.keys(weights)) {
    if (!keys.includes(key)) errors.push(problem(key, 'weightUnknown', { key }))
  }
  if (!errors.length) {
    const total = keys.reduce((sum, key) => sum + weights[key], 0)
    if (total !== 100) errors.push(problem('total', 'weightsTotal', { total }))
  }
  return errors
}

/**
 * favoriteBuiltinQuestionKeys (V0.3, D15): a list of non-empty strings,
 * de-duplicated. Keys of questions that no longer exist are kept (harmless;
 * the question bank simply does not show them).
 * @returns {{ keys: string[], errors: { field: string, message: string }[] }}
 */
export function validateFavoriteQuestionKeys(raw) {
  if (raw === undefined || raw === null) return { keys: [], errors: [] }
  if (!Array.isArray(raw) || !raw.every((key) => typeof key === 'string' && key.trim() !== '')) {
    return { keys: [], errors: [problem('favoriteBuiltinQuestionKeys', 'favoritesInvalid')] }
  }
  return { keys: [...new Set(raw.map((key) => key.trim()))], errors: [] }
}

/**
 * Validates the workspace `settings` object. Missing settings or missing
 * entries fall back to defaults; present but invalid values are errors.
 * Unknown settings are dropped.
 * @returns {{ settings: object, errors: { field: string, message: string }[] }}
 */
export function validateSettings(raw) {
  const defaults = createDefaultSettings()
  if (raw === undefined || raw === null) return { settings: defaults, errors: [] }
  if (!isPlainObject(raw)) return { settings: defaults, errors: [{ field: 'settings', message: 'Settings must be an object.' }] }

  const errors = []
  const settings = { ...defaults }

  const weights = raw.opportunityEvaluationWeights
  if (weights !== undefined) {
    const weightErrors = validateEvaluationWeights(weights).map((error) => ({
      ...error,
      field: `opportunityEvaluationWeights.${error.field}`,
    }))
    errors.push(...weightErrors)
    if (!weightErrors.length) settings.opportunityEvaluationWeights = { ...weights }
  }

  const favorites = validateFavoriteQuestionKeys(raw.favoriteBuiltinQuestionKeys)
  errors.push(...favorites.errors)
  settings.favoriteBuiltinQuestionKeys = favorites.keys

  return { settings: errors.length ? defaults : settings, errors }
}

/**
 * { field: message } map for forms (first message per field).
 * `toMessage` turns an error into display text (the UI passes localizeError).
 */
export function errorsByField(errors, toMessage = (error) => error.message) {
  const map = {}
  for (const error of errors) if (!map[error.field]) map[error.field] = toMessage(error)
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
    return fail({ code: 'invalid_root', message: t('dataFormat.notWorkspace') })
  }
  if (data.schemaVersion !== SCHEMA_VERSION) {
    return fail({
      code: 'unsupported_version',
      message: t('dataFormat.unsupportedVersion', { version: JSON.stringify(data.schemaVersion), supported: SCHEMA_VERSION }),
    })
  }
  if (data.lastUpdatedAt !== undefined && data.lastUpdatedAt !== null && !isValidIsoTimestamp(data.lastUpdatedAt)) {
    errors.push({ code: 'invalid_field', path: 'lastUpdatedAt', message: t('dataFormat.invalidLastUpdated') })
  }

  const settings = validateSettings(data.settings)
  for (const { field, message } of settings.errors) {
    errors.push({ code: 'invalid_field', path: 'settings', field, message: `settings · ${field}: ${message}` })
  }

  const workspace = { schemaVersion: SCHEMA_VERSION, lastUpdatedAt: data.lastUpdatedAt ?? null, settings: settings.settings }

  for (const collection of COLLECTIONS) {
    if (!Array.isArray(data[collection])) {
      errors.push({ code: 'missing_collection', path: collection, message: t('dataFormat.missingCollection', { collection }) })
      workspace[collection] = []
      continue
    }

    const seenIds = new Set()
    workspace[collection] = data[collection].map((raw, index) => {
      const path = `${collection}[${index}]`
      if (!isPlainObject(raw)) {
        errors.push({ code: 'invalid_record', path, message: t('dataFormat.notRecord', { path }) })
        return null
      }
      const record = normalizeRecord(collection, raw)
      const id = typeof record.id === 'string' ? record.id : undefined

      for (const { field, message } of validateRecord(collection, record, { requireSystemFields: true })) {
        errors.push({ code: 'invalid_field', path, id, field, message: `${locate(path, id)} · ${field}: ${message}` })
      }
      if (id) {
        if (seenIds.has(id)) {
          errors.push({ code: 'duplicate_id', path, id, field: 'id', message: t('dataFormat.duplicateId', { location: locate(path, id), collection }) })
        }
        seenIds.add(id)
      }
      return record
    })
  }

  // Unique fields (V0.4: one Weekly Review per week); the later record is reported.
  for (const [collection, fields] of Object.entries(UNIQUE_FIELDS)) {
    for (const field of fields) {
      const seen = new Set()
      workspace[collection].forEach((record, index) => {
        const value = record?.[field]
        if (value === null || value === undefined) return
        if (seen.has(value)) {
          const path = `${collection}[${index}]`
          errors.push({
            code: 'invalid_field',
            path,
            id: record.id,
            field,
            message: `${locate(path, record.id)} · ${field}: ${validationMessage('duplicateValue', { collection, field })}`,
          })
        }
        seen.add(value)
      })
    }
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
          message: t('dataFormat.danglingReference', {
            location: locate(path, record.id),
            field,
            target: t(`validation.referenceTargets.${to}`, {}, { fallback: to }),
          }),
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
