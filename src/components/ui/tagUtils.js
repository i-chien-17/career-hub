/**
 * Pure helpers for TagInput (02 §B2: array items are trimmed; empty items removed).
 */

/**
 * Splits raw input on commas and newlines into trimmed, non-empty items.
 * @param {string} raw
 * @returns {string[]}
 */
export function parseTagInput(raw) {
  return String(raw ?? '')
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

/**
 * Adds parsed items to `existing`, skipping case-insensitive duplicates.
 * Returns the original array when nothing was added.
 * @param {string[]} existing
 * @param {string} raw
 * @returns {string[]}
 */
export function addTags(existing, raw) {
  const seen = new Set(existing.map((tag) => tag.toLocaleLowerCase()))
  const added = []
  for (const tag of parseTagInput(raw)) {
    const key = tag.toLocaleLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      added.push(tag)
    }
  }
  return added.length ? [...existing, ...added] : existing
}

/**
 * @param {string[]} tags
 * @param {number} index
 * @returns {string[]}
 */
export function removeTagAt(tags, index) {
  return tags.filter((_, i) => i !== index)
}
