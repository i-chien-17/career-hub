/**
 * Knowledge Taxonomy (V0.4 F01, §4.1; D1, D2): Industries, Companies and Roles.
 * Pure helpers for the list pages, name matching (FR-KT-10), pickers, and the
 * reverse links shown on an entity's detail page (FR-KT-13).
 */
import { REFERENCES } from '../data/schema.js'
import { option, t } from '../i18n/index.js'
import { formatDate } from '../utils/format.js'
import { chatTitle } from './coffeeChats.js'

export const TAXONOMY_COLLECTIONS = ['industries', 'companies', 'roles']

/** URL segment under /knowledge for each collection. */
export const TAXONOMY_PATHS = { industries: 'industries', companies: 'companies', roles: 'roles' }

export const isTaxonomyCollection = (collection) => TAXONOMY_COLLECTIONS.includes(collection)
export const taxonomyListHref = (collection) => `/knowledge/${TAXONOMY_PATHS[collection]}`
export const taxonomyHref = (collection, id) => `${taxonomyListHref(collection)}/${id}`

/* ------------------------------------------------------------------ */
/* Names                                                               */
/* ------------------------------------------------------------------ */

/** Name key for comparison: trimmed, case-insensitive (FR-KT-10). */
export const nameKey = (name) => String(name ?? '').trim().toLocaleLowerCase()

/**
 * Records of `collection` whose name matches `name` (ignoring case and
 * surrounding spaces), except `excludeId`. Used for the duplicate-name hint
 * (a hint only; it never blocks saving) and for "link to existing" suggestions.
 */
export function findSameName(workspace, collection, name, excludeId = null) {
  const key = nameKey(name)
  if (!key) return []
  return workspace[collection].filter((record) => record.id !== excludeId && nameKey(record.name) === key)
}

/** Display names for records without a name or title field. */
const NAMES = {
  internships: (r) => [r.company, r.position].filter(Boolean).join(' · '),
  opportunities: (r) => [r.company, r.position].filter(Boolean).join(' · '),
  coffeeChats: (r) => [chatTitle(r), formatDate(r.meetingDate)].filter(Boolean).join(' · '),
}

/**
 * Display name of a pickable record: a per-collection label (internships,
 * opportunities, coffee chats), else its name, else its title.
 */
export const recordName = (record, collection) => NAMES[collection]?.(record) ?? record.name ?? record.title ?? ''

/** Records sorted by display name, as picker options. */
export function entityOptions(workspace, collection, { exclude = [] } = {}) {
  return sortByName(workspace[collection], collection)
    .filter((record) => !exclude.includes(record.id))
    .map((record) => ({ value: record.id, label: recordName(record, collection) }))
}

const sortByName = (records, collection) =>
  [...records].sort((a, b) => recordName(a, collection).localeCompare(recordName(b, collection), undefined, { sensitivity: 'base' }))

/** Records for ids, in id order; ids without a record are skipped. */
export function recordsByIds(workspace, collection, ids = []) {
  const byId = new Map(workspace[collection].map((record) => [record.id, record]))
  return ids.map((id) => byId.get(id)).filter(Boolean)
}

/* ------------------------------------------------------------------ */
/* List page: query, filter, sort (FR-KT-04)                           */
/* ------------------------------------------------------------------ */

export const TAXONOMY_SORT_OPTIONS = [
  option('name', 'lists.sort.name'),
  option('added', 'lists.sort.added'),
  option('updated', 'lists.sort.updated'),
]

export const DEFAULT_TAXONOMY_QUERY = { q: '', tag: '', sort: 'name' }
const SORTS = new Set(['name', 'added', 'updated'])

export function parseTaxonomyQuery(params) {
  const query = { ...DEFAULT_TAXONOMY_QUERY }
  for (const key of ['q', 'tag']) query[key] = (params.get(key) ?? '').trim() === '' ? '' : params.get(key)
  const sort = params.get('sort')
  if (sort && SORTS.has(sort)) query.sort = sort
  return query
}

export function toTaxonomySearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_TAXONOMY_QUERY[key]) params.set(key, value)
  }
  return params
}

export const hasActiveTaxonomyFilters = (query) => Boolean(query.q.trim() || query.tag)

const lower = (value) => String(value ?? '').toLocaleLowerCase()

/** Search covers name, description, website, notes, and tags; every term must match. */
export function filterTaxonomy(records, query) {
  const terms = lower(query.q.trim()).split(/\s+/).filter(Boolean)
  return records.filter((record) => {
    if (query.tag && !record.tags.some((tag) => lower(tag) === lower(query.tag))) return false
    if (!terms.length) return true
    const haystack = lower([record.name, record.description, record.website, record.notes, ...record.tags].filter(Boolean).join(' \n '))
    return terms.every((term) => haystack.includes(term))
  })
}

export function sortTaxonomy(records, sort) {
  switch (sort) {
    case 'added':
      return [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'updated':
      return [...records].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    default:
      return sortByName(records)
  }
}

/* ------------------------------------------------------------------ */
/* Reverse links (FR-KT-13)                                            */
/* ------------------------------------------------------------------ */

/** Display order of the reverse-link groups on an entity detail page. */
const REVERSE_ORDER = ['knowledgeItems', 'opportunities', 'contacts', 'coffeeChats', 'resources']

/**
 * Records that link to (collection, id), grouped by referencing collection
 * (one group per collection, even when several fields point here), in the
 * order of REVERSE_ORDER. Only collections that can link here are listed;
 * a group may be empty.
 * @returns {{ collection: string, records: object[] }[]}
 */
export function reverseLinks(workspace, collection, id) {
  const references = REFERENCES.filter((reference) => reference.to === collection)
  const collections = [...new Set(references.map((reference) => reference.from))].sort(
    (a, b) => rank(a) - rank(b),
  )
  return collections.map((from) => ({
    collection: from,
    records: workspace[from].filter((record) =>
      references.some((reference) => {
        if (reference.from !== from) return false
        const value = record[reference.field]
        return reference.many ? Array.isArray(value) && value.includes(id) : value === id
      }),
    ),
  }))
}

const rank = (collection) => {
  const index = REVERSE_ORDER.indexOf(collection)
  return index === -1 ? REVERSE_ORDER.length : index
}

/** Number of records linking to each entity of `collection`, by entity id. */
export function countArticleLinks(workspace, collection) {
  const field = { industries: 'industryIds', companies: 'companyIds', roles: 'roleIds' }[collection]
  const counts = new Map()
  for (const item of workspace.knowledgeItems) {
    for (const id of item[field] ?? []) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}

/* ------------------------------------------------------------------ */
/* Article: related-role text → Role entity (FR-KT-14)                 */
/* ------------------------------------------------------------------ */

/**
 * For each related-role text on an article, what the detail page can offer:
 *   { name, status: 'linked' }               a Role with this name is already linked
 *   { name, status: 'link', role }           a Role with this name exists; offer to link it
 *   { name, status: 'create' }               no Role with this name; offer to create it
 * Nothing is converted automatically; the user confirms each one.
 */
export function relatedRoleActions(workspace, item) {
  return item.relatedRoles.map((name) => {
    const [match] = findSameName(workspace, 'roles', name)
    if (!match) return { name, status: 'create' }
    if (item.roleIds.includes(match.id)) return { name, status: 'linked', role: match }
    return { name, status: 'link', role: match }
  })
}

/* ------------------------------------------------------------------ */
/* Opportunity: suggest a link from the company / position text (D2)   */
/* ------------------------------------------------------------------ */

/**
 * An existing Company (or Role) whose name equals the opportunity's company
 * (or position) text, when it is not linked yet. Only a suggestion: the user
 * decides whether to link.
 * @returns {object | null}
 */
export function suggestEntityFor(workspace, collection, text, linkedId) {
  if (linkedId) return null
  return findSameName(workspace, collection, text)[0] ?? null
}

/** Display name of a taxonomy collection, e.g. "Industries" (used by tabs and headings). */
export const taxonomyTitle = (collection) => t(`taxonomy.${collection}.title`)
