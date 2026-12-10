/**
 * Human-readable descriptions of references for delete confirmations (02 §A8).
 */
import { joinWithAnd } from '../utils/format.js'
import { t } from '../i18n/index.js'

/**
 * [{ collection: 'reviews', count: 2 }, { collection: 'calendarEvents', count: 1 }]
 *   → "2 reviews and 1 calendar event"
 */
export function describeReferenceCounts(entries) {
  return joinWithAnd(
    entries
      .filter((entry) => entry.count > 0)
      .map(({ collection, count }) => t(`records.count.${collection}`, { count }, { fallback: `${count} ${collection}` })),
  )
}

/**
 * Full confirmation message for deleting a record.
 * @param {string} collection collection of the record being deleted
 * @param {{ collection: string, count: number }[]} entries from countReferences
 */
export function buildDeleteMessage(collection, entries) {
  const noun = t(`records.noun.${collection}`, {}, { fallback: collection })
  const linked = describeReferenceCounts(entries)
  if (!linked) return t('deleteDialog.permanent', { noun })
  const count = entries.reduce((sum, entry) => sum + entry.count, 0)
  return t('deleteDialog.linked', { linked, noun, count })
}
