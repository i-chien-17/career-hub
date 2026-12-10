/**
 * AI-assisted Import (V0.3 §3.2): prompt generation and checking the JSON a
 * user pastes back from an external AI. Pure functions; nothing is sent
 * anywhere and nothing is written here — the record is created only when the
 * user confirms the prefilled form.
 *
 * One record at a time, for three types. Only the fields listed in
 * IMPORT_TYPES are taken from the JSON; anything else is reported as ignored
 * and never stored. Invalid JSON, enum values, dates, times, or URLs reject
 * the whole paste with a reason per field. Missing required fields are not
 * rejected: the user fills them in the preview form, which blocks saving
 * until they are valid.
 */
import { ENTERPRISE_EVENT_TYPES, KNOWLEDGE_CATEGORIES, OPPORTUNITY_CATEGORIES, WORK_MODES, FIELD_DEFINITIONS } from './schema.js'
import { collectionFieldLabel, normalizeRecord, validateRecord } from './validators.js'
import { has, t } from '../i18n/index.js'

/**
 * fields: what the AI may fill (user-state fields such as status, ratings,
 * and personal notes are left to the user).
 * urlField: where the source URL the user entered is kept for checking.
 * enums: option lists, for allowed values and their labels in the prompt.
 */
export const IMPORT_TYPES = {
  opportunities: {
    fields: ['company', 'position', 'category', 'source', 'sourceUrl', 'jobUrl', 'location', 'workMode', 'description', 'requirements', 'postedDate', 'deadline', 'tags'],
    urlField: 'sourceUrl',
    enums: { category: OPPORTUNITY_CATEGORIES, workMode: WORK_MODES },
  },
  enterpriseEvents: {
    fields: ['title', 'organizer', 'type', 'sourceUrl', 'location', 'startDate', 'endDate', 'startTime', 'endTime', 'registrationDeadline', 'tags'],
    urlField: 'sourceUrl',
    enums: { type: ENTERPRISE_EVENT_TYPES },
  },
  knowledgeItems: {
    fields: ['title', 'category', 'url', 'source', 'author', 'relatedRoles', 'relatedSkills', 'summary', 'keyTakeaways', 'tags'],
    urlField: 'url',
    enums: { category: KNOWLEDGE_CATEGORIES },
  },
}

export const IMPORT_TYPE_KEYS = Object.keys(IMPORT_TYPES)

const definitionOf = (collection, field) => FIELD_DEFINITIONS[collection][field]

/* ------------------------------------------------------------------ */
/* Prompt                                                              */
/* ------------------------------------------------------------------ */

/** "company (text, required): Company — hint" in the active language. */
function describeField(collection, field) {
  const definition = definitionOf(collection, field)
  const enumOptions = IMPORT_TYPES[collection].enums[field]
  const kind = enumOptions
    ? t('aiImport.prompt.kinds.enum', { values: enumOptions.map((o) => `${o.value} (${o.label})`).join(', ') })
    : t(`aiImport.prompt.kinds.${definition.kind}`)
  const required = definition.required ? t('aiImport.prompt.requiredMark') : ''
  const hintKey = `aiImport.prompt.hints.${collection}.${field}`
  const hint = has(hintKey) ? t('aiImport.prompt.hintSeparator') + t(hintKey) : ''
  return `- ${field} (${kind}${required}): ${collectionFieldLabel(collection, field)}${hint}`
}

/** Identifies the inputs a prompt was generated from (to warn when they change). */
export const promptSourceKey = ({ type, url = '', text = '' }) => JSON.stringify([type, url.trim(), text.trim()])

/** Suggested import type for a Career Inbox item (P7): resources are usually reading. */
export const importTypeForInboxItem = (item) => (item?.type === 'resource' ? 'knowledgeItems' : 'opportunities')

/** Rule keys for a type's prompt; time rules only where there are time fields. */
function promptRules(collection) {
  const hasTimes = IMPORT_TYPES[collection].fields.some((field) => definitionOf(collection, field).kind === 'time')
  return ['onlyJson', 'onlyFields', 'noGuess', 'dates', ...(hasTimes ? ['times'] : []), 'urls', 'enums', 'lists', 'language', ...(hasTimes ? ['eventTimes'] : [])]
}

/** Empty JSON object with every importable field, as a format example. */
export function jsonTemplate(collection) {
  const template = {}
  for (const field of IMPORT_TYPES[collection].fields) template[field] = definitionOf(collection, field).kind === 'list' ? [] : null
  return JSON.stringify(template, null, 2)
}

/**
 * Prompt for an external AI in the active interface language (§3.2):
 * fields and allowed values, leave unknowns empty, YYYY-MM-DD, JSON only.
 * @param {string} collection one of IMPORT_TYPE_KEYS
 * @param {{ url?: string, text?: string }} source
 */
export function buildPrompt(collection, { url = '', text = '' } = {}) {
  const type = t(`aiImport.types.${collection}`)
  const lines = [
    t('aiImport.prompt.intro', { type }),
    '',
    t('aiImport.prompt.rulesHeading'),
    ...promptRules(collection).map((rule) => `- ${t(`aiImport.prompt.rules.${rule}`)}`),
    '',
    t('aiImport.prompt.fieldsHeading'),
    ...IMPORT_TYPES[collection].fields.map((field) => describeField(collection, field)),
    '',
    t('aiImport.prompt.templateHeading'),
    jsonTemplate(collection),
    '',
    t('aiImport.prompt.sourceHeading'),
  ]
  if (url.trim()) lines.push(t('aiImport.prompt.sourceUrl', { url: url.trim() }))
  if (text.trim()) lines.push(t('aiImport.prompt.sourceText'), '"""', text.trim(), '"""')
  else lines.push(t('aiImport.prompt.urlOnly'))
  return lines.join('\n')
}

/* ------------------------------------------------------------------ */
/* Parsing and validation                                              */
/* ------------------------------------------------------------------ */

/** Removes one surrounding Markdown code fence (```json … ```), if any. */
export function stripCodeFence(raw) {
  const text = String(raw ?? '').trim()
  const match = text.match(/^```[\w-]*[ \t]*\r?\n?([\s\S]*?)\r?\n?```$/)
  return match ? match[1].trim() : text
}

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

const reject = (errors) => ({ ok: false, errors })
const generalError = (code, params) => ({ field: null, code, message: t(`aiImport.errors.${code}`, params) })

/**
 * Checks pasted JSON for one record.
 * @param {string} collection one of IMPORT_TYPE_KEYS
 * @param {string} raw pasted text
 * @param {{ sourceUrl?: string }} [options] URL the user entered; it is kept
 *   in the type's URL field (over any URL in the JSON) so the record can be checked.
 * @returns {{ ok: true, values: object, ignored: string[] }
 *         | { ok: false, errors: { field: string|null, code: string, message: string, allowed?: string[] }[] }}
 *   values: importable fields only, ready to prefill the record form.
 */
export function parseAiImport(collection, raw, { sourceUrl = '' } = {}) {
  const config = IMPORT_TYPES[collection]
  if (!config) throw new Error(`Unsupported import type: ${collection}`)

  const text = stripCodeFence(raw)
  if (!text) return reject([generalError('empty')])

  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    return reject([generalError('invalidJson', { detail: error.message })])
  }
  if (Array.isArray(data)) return reject([generalError('oneAtATime')])
  if (!isPlainObject(data)) return reject([generalError('notObject')])

  const allowed = new Set(config.fields)
  const candidate = {}
  const ignored = []
  for (const [key, value] of Object.entries(data)) {
    if (allowed.has(key)) candidate[key] = value
    else ignored.push(key)
  }

  if (sourceUrl.trim()) candidate[config.urlField] = sourceUrl.trim()
  // Enterprise events: all-day unless a start time is given (allDay itself is not asked for).
  if (collection === 'enterpriseEvents') {
    const start = candidate.startTime
    candidate.allDay = start === undefined || start === null || (typeof start === 'string' && start.trim() === '')
  }

  const record = normalizeRecord(collection, candidate)
  // Missing required values are filled in the preview form, not rejected.
  const errors = validateRecord(collection, record)
    .filter((error) => error.code !== 'required')
    .map((error) => {
      const options = config.enums[error.field]
      return error.code === 'unsupportedValue' && options ? { ...error, allowed: options.map((o) => o.value) } : error
    })
  if (errors.length) return reject(errors)

  const values = {}
  for (const field of [...config.fields, ...(collection === 'enterpriseEvents' ? ['allDay'] : [])]) values[field] = record[field]
  return { ok: true, values, ignored }
}

/** Required importable fields still empty after parsing (shown as a hint in the preview). */
export function missingRequired(collection, values) {
  return IMPORT_TYPES[collection].fields.filter((field) => {
    if (!definitionOf(collection, field).required) return false
    const value = values[field]
    return value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)
  })
}
