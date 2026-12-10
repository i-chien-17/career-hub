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
 * @param {{ collection: string, count: number }[]} entries from countReferences (links that will be cleared)
 * @param {{ collection: string, count: number }[]} [cascade] from countCascade (records deleted with it, V0.3)
 *   e.g. "This goal and its 3 milestones and 8 actions will be permanently deleted."
 */
export function buildDeleteMessage(collection, entries, cascade = []) {
  const noun = t(`records.noun.${collection}`, {}, { fallback: collection })
  const linked = describeReferenceCounts(entries)
  const linkedCount = entries.reduce((sum, entry) => sum + entry.count, 0)
  const deleted = describeReferenceCounts(cascade)
  if (deleted) {
    const message = t('deleteDialog.cascade', { noun, deleted })
    return linked ? `${t('deleteDialog.linkedNote', { linked, noun, count: linkedCount })} ${message}` : message
  }
  if (!linked) return t('deleteDialog.permanent', { noun })
  return t('deleteDialog.linked', { linked, noun, count: linkedCount })
}
