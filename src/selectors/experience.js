/**
 * Experience Hub list logic (pure): periods and ordering (03 §3.4).
 */
import { PROFILE_TYPES } from '../data/schema.js'
import { compareDateStrings } from '../utils/date.js'
import { formatDate } from '../utils/format.js'
import { t } from '../i18n/index.js'

/**
 * "Jun 1, 2026 – Aug 31, 2026"; open end → "Jun 1, 2026 – Present"
 * (an internship with no end date is ongoing, 02 §B5).
 * openEndLabel null → "From Jun 1, 2026" (projects: no end date is not "ongoing").
 * Only an end date → "Until Aug 31, 2026". Neither → "".
 */
export function formatPeriod(startDate, endDate, { openEndLabel = t('time.present') } = {}) {
  const start = formatDate(startDate)
  const end = formatDate(endDate)
  if (start && end) return start === end ? start : `${start} – ${end}`
  if (start) return openEndLabel ? `${start} – ${openEndLabel}` : t('time.from', { date: start })
  if (end) return t('time.until', { date: end })
  return ''
}

/**
 * Most recent first: ongoing (start, no end) first, then by end date,
 * then start date; undated records last. Ties → most recently updated.
 */
export function sortByPeriod(records) {
  const rank = (r) => (r.startDate && !r.endDate ? 0 : r.endDate || r.startDate ? 1 : 2)
  return [...records].sort((a, b) => {
    const byRank = rank(a) - rank(b)
    if (byRank) return byRank
    const aKey = a.endDate || a.startDate
    const bKey = b.endDate || b.startDate
    if (aKey && bKey) {
      const byDate = compareDateStrings(bKey, aKey) || compareDateStrings(b.startDate ?? bKey, a.startDate ?? aKey)
      if (byDate) return byDate
    }
    return b.updatedAt.localeCompare(a.updatedAt)
  })
}

const PROFILE_ORDER = PROFILE_TYPES.map((t) => t.value)

/** Profile items grouped by type (list order of PROFILE_TYPES), then title. */
export function sortProfileItems(items) {
  return [...items].sort(
    (a, b) =>
      PROFILE_ORDER.indexOf(a.type) - PROFILE_ORDER.indexOf(b.type) ||
      a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }),
  )
}

/** Concatenates string lists, dropping case-insensitive duplicates (first spelling wins). */
export function mergeUnique(...lists) {
  const seen = new Set()
  const result = []
  for (const value of lists.flat()) {
    const key = value.toLocaleLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result.push(value)
    }
  }
  return result
}

/**
 * Opportunities that use a resume version (V0.2 P6-2), most recently
 * updated first.
 */
export function getResumeUsage(opportunities, resumeVersionId) {
  return opportunities
    .filter((o) => o.resumeVersionId === resumeVersionId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}
