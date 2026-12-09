/**
 * Human-readable descriptions of references for delete confirmations (02 §A8).
 */
import { joinWithAnd, pluralize } from '../utils/format.js'

const NOUNS = {
  opportunities: ['opportunity', 'opportunities'],
  reviews: ['review', 'reviews'],
  calendarEvents: ['calendar event', 'calendar events'],
  knowledgeItems: ['knowledge item', 'knowledge items'],
}

/**
 * [{ collection: 'reviews', count: 2 }, { collection: 'calendarEvents', count: 1 }]
 *   → "2 reviews and 1 calendar event"
 */
export function describeReferenceCounts(entries) {
  return joinWithAnd(
    entries
      .filter((entry) => entry.count > 0)
      .map(({ collection, count }) => {
        const [singular, plural] = NOUNS[collection] ?? [collection, collection]
        return pluralize(count, singular, plural)
      }),
  )
}

/**
 * Full confirmation message for deleting a record.
 * @param {string} recordNoun e.g. "opportunity", "resume version"
 * @param {{ collection: string, count: number }[]} entries from countReferences
 */
export function buildDeleteMessage(recordNoun, entries) {
  const linked = describeReferenceCounts(entries)
  if (!linked) return `This ${recordNoun} will be permanently deleted.`
  const total = entries.reduce((sum, entry) => sum + entry.count, 0)
  return `${linked} ${total === 1 ? 'is' : 'are'} linked to this ${recordNoun}. The links will be removed; those records will be kept. This ${recordNoun} will be permanently deleted.`
}
