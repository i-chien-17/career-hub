/**
 * Opportunity list logic (pure): URL query parsing, filtering, sorting
 * (03 §3.2, 02 §B3 status groups).
 */
import { DEFAULT_EVALUATION_WEIGHTS, OPPORTUNITY_CATEGORIES, OPPORTUNITY_STATUSES, STATUS_GROUPS } from '../data/schema.js'
import { compareDateStrings } from '../utils/date.js'
import { compareByScore } from './evaluation.js'

export const SORT_OPTIONS = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'created', label: 'Recently added' },
  { value: 'deadline', label: 'Deadline (soonest first)' },
  { value: 'score', label: 'Priority score (highest first)' },
]

export const DEADLINE_FILTERS = [
  { value: 'upcoming', label: 'Upcoming deadlines' },
  { value: 'expired', label: 'Expired deadlines' },
]

export const DEFAULT_QUERY = { q: '', category: '', status: '', group: '', deadline: '', sort: 'updated' }

const allowed = (list) => new Set(list.map((item) => item.value ?? item))

const VALID = {
  category: allowed(OPPORTUNITY_CATEGORIES),
  status: allowed(OPPORTUNITY_STATUSES),
  group: new Set(Object.keys(STATUS_GROUPS)),
  deadline: allowed(DEADLINE_FILTERS),
  sort: allowed(SORT_OPTIONS),
}

/**
 * Reads list state from URL search params. Unknown values are ignored
 * (a hand-edited or outdated URL never breaks the page).
 * @param {URLSearchParams} params
 */
export function parseOpportunityQuery(params) {
  const query = { ...DEFAULT_QUERY, q: params.get('q') ?? '' }
  for (const key of ['category', 'status', 'group', 'deadline', 'sort']) {
    const value = params.get(key)
    if (value && VALID[key].has(value)) query[key] = value
  }
  return query
}

/** Query → URL search params, omitting defaults. */
export function toOpportunitySearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_QUERY[key]) params.set(key, value)
  }
  return params
}

export function hasActiveFilters(query) {
  return Boolean(query.q.trim() || query.category || query.status || query.group || query.deadline)
}

/**
 * @param {object[]} opportunities
 * @param {typeof DEFAULT_QUERY} query
 * @param {string} today "YYYY-MM-DD"
 */
export function filterOpportunities(opportunities, query, today) {
  const terms = query.q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const groupStatuses = query.group ? STATUS_GROUPS[query.group].statuses : null

  return opportunities.filter((opportunity) => {
    if (query.category && opportunity.category !== query.category) return false
    if (query.status && opportunity.status !== query.status) return false
    if (groupStatuses && !groupStatuses.includes(opportunity.status)) return false

    if (query.deadline) {
      if (!opportunity.deadline) return false
      const cmp = compareDateStrings(opportunity.deadline, today)
      if (query.deadline === 'upcoming' && cmp < 0) return false
      if (query.deadline === 'expired' && cmp >= 0) return false
    }

    if (terms.length) {
      // Search company, position, and notes (03 §3.2); every term must match.
      const haystack = [opportunity.company, opportunity.position, opportunity.notes]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase()
      if (!terms.every((term) => haystack.includes(term))) return false
    }
    return true
  })
}

/**
 * Returns a new sorted array. Records without a deadline sort last.
 * "score" uses the workspace weights; not-evaluated records sort last.
 */
export function sortOpportunities(opportunities, sort, weights = DEFAULT_EVALUATION_WEIGHTS) {
  const list = [...opportunities]
  switch (sort) {
    case 'score':
      return list.sort((a, b) => compareByScore(a, b, weights))
    case 'deadline':
      return list.sort((a, b) => {
        if (!a.deadline && !b.deadline) return b.updatedAt.localeCompare(a.updatedAt)
        if (!a.deadline) return 1
        if (!b.deadline) return -1
        return compareDateStrings(a.deadline, b.deadline) || b.updatedAt.localeCompare(a.updatedAt)
      })
    case 'created':
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    default:
      return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
}

/** Number of opportunities in each quick-tab group (for tab counters). */
export function countByGroup(opportunities, groupKeys) {
  return Object.fromEntries(
    groupKeys.map((key) => [key, opportunities.filter((o) => STATUS_GROUPS[key].statuses.includes(o.status)).length]),
  )
}

/** "Company A · Data Intern" — used in accessible names and confirmations. */
export const opportunityLabel = (opportunity) => `${opportunity.company} · ${opportunity.position}`
