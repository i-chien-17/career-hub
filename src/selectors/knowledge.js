/**
 * Knowledge Library list logic (pure): URL query parsing, filtering, sorting
 * (03 §3.3, 02 §A3).
 */
import { KNOWLEDGE_CATEGORIES, READ_STATUSES } from '../data/schema.js'

export const KNOWLEDGE_SORT_OPTIONS = [
  { value: 'added', label: 'Recently added' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'title', label: 'Title (A–Z)' },
]

/** Short tab labels for the category quick tabs (03 §3.3 wireframe). */
export const KNOWLEDGE_TAB_LABELS = {
  article: 'Articles',
  industry_research: 'Industry',
  role_knowledge: 'Roles',
  skill_note: 'Skills',
  career_insight: 'Insights',
}

/**
 * role / skill / tag hold one exact value (case-insensitive), set by
 * clicking a chip on a list row or detail page.
 */
export const DEFAULT_KNOWLEDGE_QUERY = { q: '', category: '', status: '', role: '', skill: '', tag: '', sort: 'added' }

const VALID = {
  category: new Set(KNOWLEDGE_CATEGORIES.map((c) => c.value)),
  status: new Set(READ_STATUSES.map((s) => s.value)),
  sort: new Set(KNOWLEDGE_SORT_OPTIONS.map((s) => s.value)),
}

/** Unknown enum values are ignored so an outdated URL never breaks the page. */
export function parseKnowledgeQuery(params) {
  const query = { ...DEFAULT_KNOWLEDGE_QUERY }
  for (const key of ['q', 'role', 'skill', 'tag']) query[key] = (params.get(key) ?? '').trim() === '' ? '' : params.get(key)
  for (const key of ['category', 'status', 'sort']) {
    const value = params.get(key)
    if (value && VALID[key].has(value)) query[key] = value
  }
  return query
}

export function toKnowledgeSearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_KNOWLEDGE_QUERY[key]) params.set(key, value)
  }
  return params
}

export function hasActiveKnowledgeFilters(query) {
  return Boolean(query.q.trim() || query.category || query.status || query.role || query.skill || query.tag)
}

const lower = (value) => String(value ?? '').toLocaleLowerCase()
const includesValue = (list, value) => list.some((item) => lower(item) === lower(value))

/**
 * Search covers title, source, author, summary, key takeaways, personal
 * notes, tags, and related roles/skills; every term must match somewhere.
 */
export function filterKnowledge(items, query) {
  const terms = lower(query.q.trim()).split(/\s+/).filter(Boolean)

  return items.filter((item) => {
    if (query.category && item.category !== query.category) return false
    if (query.status && item.readStatus !== query.status) return false
    if (query.role && !includesValue(item.relatedRoles, query.role)) return false
    if (query.skill && !includesValue(item.relatedSkills, query.skill)) return false
    if (query.tag && !includesValue(item.tags, query.tag)) return false

    if (terms.length) {
      const haystack = lower(
        [
          item.title,
          item.source,
          item.author,
          item.summary,
          item.personalNotes,
          ...item.keyTakeaways,
          ...item.tags,
          ...item.relatedRoles,
          ...item.relatedSkills,
        ]
          .filter(Boolean)
          .join(' \n '),
      )
      if (!terms.every((term) => haystack.includes(term))) return false
    }
    return true
  })
}

/** Returns a new sorted array. */
export function sortKnowledge(items, sort) {
  const list = [...items]
  switch (sort) {
    case 'title':
      return list.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }))
    case 'updated':
      return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    default:
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }
}

export function countByCategory(items) {
  const counts = Object.fromEntries(KNOWLEDGE_CATEGORIES.map((c) => [c.value, 0]))
  for (const item of items) if (item.category in counts) counts[item.category] += 1
  return counts
}
