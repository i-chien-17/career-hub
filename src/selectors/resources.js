/**
 * Resource Directory (V0.4 F02, §4.2). Pure helpers for the list page
 * (FR-RD-03, FR-RD-06) and the duplicate-URL hint (FR-RD-07).
 */
import { RESOURCE_CATEGORIES } from '../data/schema.js'
import { option } from '../i18n/index.js'

export const resourceHref = (id) => `/resources/${id}`

/** Filter param → linked-entity field on a resource. */
export const RESOURCE_ENTITY_FILTERS = [
  { param: 'industry', field: 'industryIds', collection: 'industries' },
  { param: 'company', field: 'companyIds', collection: 'companies' },
  { param: 'role', field: 'roleIds', collection: 'roles' },
]

/* ------------------------------------------------------------------ */
/* URL normalization (FR-RD-07)                                        */
/* ------------------------------------------------------------------ */

/**
 * Comparison key for a URL, so that the same page written slightly
 * differently is recognized: the scheme (http/https), a leading "www.", the
 * case of the host, a default port, a trailing slash, and the #fragment are
 * ignored. The path and query are kept as written (they can be
 * case-sensitive). Returns null for anything that is not an http(s) URL.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  let url
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (!host) return null
  const port = url.port && url.port !== '80' && url.port !== '443' ? `:${url.port}` : ''
  const path = url.pathname.replace(/\/+$/, '')
  return `${host}${port}${path}${url.search}`
}

/**
 * Other resources whose URL normalizes to the same key as `url`, except
 * `excludeId` (the record being edited). Only a hint: saving is never blocked.
 */
export function findDuplicateUrl(workspace, url, excludeId = null) {
  const key = normalizeUrl(url)
  if (!key) return []
  return workspace.resources.filter((resource) => resource.id !== excludeId && normalizeUrl(resource.url) === key)
}

/* ------------------------------------------------------------------ */
/* List page: query, filter, sort                                      */
/* ------------------------------------------------------------------ */

export const RESOURCE_SORT_OPTIONS = [
  option('name', 'lists.sort.name'),
  option('added', 'lists.sort.added'),
  option('updated', 'lists.sort.updated'),
]

export const DEFAULT_RESOURCE_QUERY = { q: '', category: '', tag: '', industry: '', company: '', role: '', sort: 'name' }
const SORTS = new Set(['name', 'added', 'updated'])
const CATEGORIES = new Set(RESOURCE_CATEGORIES.map((c) => c.value))

export function parseResourceQuery(params) {
  const query = { ...DEFAULT_RESOURCE_QUERY }
  for (const key of ['q', 'tag', 'industry', 'company', 'role']) {
    const value = params.get(key) ?? ''
    query[key] = value.trim() === '' ? '' : value
  }
  const category = params.get('category')
  if (category && CATEGORIES.has(category)) query.category = category
  const sort = params.get('sort')
  if (sort && SORTS.has(sort)) query.sort = sort
  return query
}

export function toResourceSearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_RESOURCE_QUERY[key]) params.set(key, value)
  }
  return params
}

/** True when anything other than the category tab and sort narrows the list. */
export const hasActiveResourceFilters = (query) =>
  Boolean(query.q.trim() || query.tag || query.industry || query.company || query.role)

const lower = (value) => String(value ?? '').toLocaleLowerCase()

/**
 * Category, tag, linked entity, and keyword search (name, URL, description,
 * notes, tags); every search term must match.
 */
export function filterResources(records, query) {
  const terms = lower(query.q.trim()).split(/\s+/).filter(Boolean)
  return records.filter((record) => {
    if (query.category && record.category !== query.category) return false
    if (query.tag && !record.tags.some((tag) => lower(tag) === lower(query.tag))) return false
    for (const { param, field } of RESOURCE_ENTITY_FILTERS) {
      if (query[param] && !record[field].includes(query[param])) return false
    }
    if (!terms.length) return true
    const haystack = lower([record.name, record.url, record.description, record.notes, ...record.tags].filter(Boolean).join(' \n '))
    return terms.every((term) => haystack.includes(term))
  })
}

export function sortResources(records, sort) {
  switch (sort) {
    case 'added':
      return [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'updated':
      return [...records].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    default:
      return [...records].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  }
}

/** Number of resources in each category (every category present, possibly 0). */
export function countResourcesByCategory(records) {
  const counts = Object.fromEntries(RESOURCE_CATEGORIES.map((c) => [c.value, 0]))
  for (const record of records) if (record.category in counts) counts[record.category] += 1
  return counts
}
