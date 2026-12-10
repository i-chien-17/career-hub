/**
 * Career Inbox list logic (pure, V0.2 §3.7): URL query, filtering, ordering.
 * Archived items are hidden unless the "archived" view is chosen.
 */
import { INBOX_TYPES } from '../data/schema.js'
import { option } from '../i18n/index.js'

export const INBOX_VIEWS = [option('inbox', 'lists.inboxView.inbox', { key: 'inbox' }), option('archived', 'lists.inboxView.archived', { key: 'archived' })]

export const DEFAULT_INBOX_QUERY = { view: 'inbox', q: '', type: '' }

const TYPES = new Set(INBOX_TYPES.map((t) => t.value))

export function parseInboxQuery(params) {
  const view = params.get('view') === 'archived' ? 'archived' : 'inbox'
  const type = params.get('type')
  return { view, q: params.get('q') ?? '', type: type && TYPES.has(type) ? type : '' }
}

/** Query → URL search params, omitting defaults. */
export function toInboxSearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_INBOX_QUERY[key]) params.set(key, value)
  }
  return params
}

export const hasActiveInboxFilters = (query) => Boolean(query.q.trim() || query.type)

export const isArchived = (item) => Boolean(item.archivedAt)

/** Every search term must appear in the content or the URL (case-insensitive). */
export function filterInboxItems(items, query) {
  const terms = query.q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return items.filter((item) => {
    if (isArchived(item) !== (query.view === 'archived')) return false
    if (query.type && item.type !== query.type) return false
    if (terms.length) {
      const haystack = `${item.content} ${item.url ?? ''}`.toLocaleLowerCase()
      if (!terms.every((term) => haystack.includes(term))) return false
    }
    return true
  })
}

/** Inbox: newest first (createdAt). Archived: most recently archived first. */
export function sortInboxItems(items, view) {
  const key = view === 'archived' ? 'archivedAt' : 'createdAt'
  return [...items].sort((a, b) => (b[key] ?? '').localeCompare(a[key] ?? '') || b.createdAt.localeCompare(a.createdAt))
}

export function countInboxViews(items) {
  const archived = items.filter(isArchived).length
  return { inbox: items.length - archived, archived }
}
