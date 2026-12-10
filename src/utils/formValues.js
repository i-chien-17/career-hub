/**
 * Conversion between stored records and form state (02 §B2 input conventions).
 *
 * Form state:
 *   - text/date/time/url/ref/enum/int → string ('' when empty)
 *   - bool → boolean
 *   - TagInput lists and reference lists (refList) → string[]
 *   - object lists (objectList, V0.3 Coffee Chat questions) → the stored array, unchanged
 *   - multiline lists (one item per line) → string
 * The data layer (normalizeRecord) trims values and turns '' into null.
 */
import { FIELD_DEFINITIONS, defaultValueFor } from '../data/schema.js'

/** "a\n\n b \n" → ["a", "b"] */
export function linesToList(text) {
  return String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** ["a", "b"] → "a\nb" */
export function listToLines(list) {
  return Array.isArray(list) ? list.join('\n') : ''
}

/**
 * @param {string} collection
 * @param {object | null} record existing record, or null for a new one
 * @param {{ multiline?: string[], defaults?: object }} [options]
 */
export function toFormValues(collection, record, { multiline = [], defaults = {} } = {}) {
  const values = {}
  for (const [field, definition] of Object.entries(FIELD_DEFINITIONS[collection])) {
    const value = record ? record[field] : (defaults[field] ?? defaultValueFor(definition))
    if (multiline.includes(field)) values[field] = listToLines(value)
    else if (definition.kind === 'list' || definition.kind === 'refList' || definition.kind === 'objectList') values[field] = Array.isArray(value) ? value : []
    else if (definition.kind === 'bool') values[field] = Boolean(value)
    else values[field] = value === null || value === undefined ? '' : String(value)
  }
  return values
}

/** Form state → input for createRecord / updateRecord. */
export function fromFormValues(values, { multiline = [] } = {}) {
  const input = { ...values }
  for (const field of multiline) input[field] = linesToList(values[field])
  return input
}
