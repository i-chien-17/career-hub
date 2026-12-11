/**
 * Contact Management (V0.4 F03, §4.3; D3). Pure helpers for the list page
 * (FR-CM-02), possible duplicates (FR-CM-09), the coffee chats of a contact
 * (FR-CM-03/04), and the meeting-time snapshot on a coffee chat (FR-CM-05,
 * FR-CM-10). Contacts are never created or merged automatically.
 */
import { option } from '../i18n/index.js'
import { sortChats } from './coffeeChats.js'

export const contactHref = (id) => `/contacts/${id}`

/* ------------------------------------------------------------------ */
/* Company shown for a contact                                         */
/* ------------------------------------------------------------------ */

/** The company text, else the linked Company's name, else ''. */
export function contactCompany(workspace, contact) {
  if (contact.companyName?.trim()) return contact.companyName
  if (!contact.companyId) return ''
  return workspace.companies.find((company) => company.id === contact.companyId)?.name ?? ''
}

/* ------------------------------------------------------------------ */
/* Possible duplicates (FR-CM-09)                                      */
/* ------------------------------------------------------------------ */

const words = (name) =>
  String(name ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .split(/[\s\p{P}\p{S}]+/u)
    .filter(Boolean)

/**
 * Two names are "similar" when they are equal after ignoring case, spaces,
 * punctuation, and full-width forms ("Amy Chen" / "amy  chen" / "陳 小明" /
 * "陳小明"), or when they have the same words in another order
 * ("Chen Amy"). Only a hint: the user decides; nothing is merged.
 */
export function similarNames(a, b) {
  const wa = words(a)
  const wb = words(b)
  if (!wa.length || !wb.length) return false
  if (wa.join('') === wb.join('')) return true
  return wa.length === wb.length && [...wa].sort().join(' ') === [...wb].sort().join(' ')
}

/** Contacts whose name is similar to `name`, except `excludeId`. */
export function findSimilarContacts(workspace, name, excludeId = null) {
  return workspace.contacts.filter((contact) => contact.id !== excludeId && similarNames(contact.name, name))
}

/* ------------------------------------------------------------------ */
/* List page: query, filter, sort (FR-CM-02)                           */
/* ------------------------------------------------------------------ */

export const CONTACT_SORT_OPTIONS = [
  option('name', 'lists.sort.name'),
  option('added', 'lists.sort.added'),
  option('updated', 'lists.sort.updated'),
]

export const DEFAULT_CONTACT_QUERY = { q: '', tag: '', sort: 'name' }
const SORTS = new Set(['name', 'added', 'updated'])

export function parseContactQuery(params) {
  const query = { ...DEFAULT_CONTACT_QUERY }
  for (const key of ['q', 'tag']) {
    const value = params.get(key) ?? ''
    query[key] = value.trim() === '' ? '' : value
  }
  const sort = params.get('sort')
  if (sort && SORTS.has(sort)) query.sort = sort
  return query
}

export function toContactSearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_CONTACT_QUERY[key]) params.set(key, value)
  }
  return params
}

export const hasActiveContactFilters = (query) => Boolean(query.q.trim() || query.tag)

const lower = (value) => String(value ?? '').toLocaleLowerCase()

/** Search covers name, company (text or linked), job title, and tags; every term must match. */
export function filterContacts(workspace, contacts, query) {
  const terms = lower(query.q.trim()).split(/\s+/).filter(Boolean)
  return contacts.filter((contact) => {
    if (query.tag && !contact.tags.some((tag) => lower(tag) === lower(query.tag))) return false
    if (!terms.length) return true
    const linked = contact.companyId ? workspace.companies.find((c) => c.id === contact.companyId)?.name : null
    const haystack = lower([contact.name, contact.companyName, linked, contact.jobTitle, ...contact.tags].filter(Boolean).join(' \n '))
    return terms.every((term) => haystack.includes(term))
  })
}

export function sortContacts(contacts, sort) {
  switch (sort) {
    case 'added':
      return [...contacts].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'updated':
      return [...contacts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    default:
      return [...contacts].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  }
}

/* ------------------------------------------------------------------ */
/* Coffee chats of a contact (FR-CM-03, FR-CM-04)                      */
/* ------------------------------------------------------------------ */

/** Coffee chats linked to the contact, latest meeting first. */
export const contactChats = (workspace, contactId) => sortChats(workspace.coffeeChats.filter((chat) => chat.contactId === contactId))

/** Number of linked coffee chats per contact id. */
export function countContactChats(workspace) {
  const counts = new Map()
  for (const chat of workspace.coffeeChats) if (chat.contactId) counts.set(chat.contactId, (counts.get(chat.contactId) ?? 0) + 1)
  return counts
}

/* ------------------------------------------------------------------ */
/* Coffee chat snapshot (FR-CM-05, FR-CM-10)                           */
/* ------------------------------------------------------------------ */

const SNAPSHOT_FIELDS = ['contactName', 'company', 'jobTitle']

/** The contact's name, company, and job title as coffee chat snapshot values. */
export function snapshotFromContact(workspace, contact) {
  return { contactName: contact.name ?? '', company: contactCompany(workspace, contact), jobTitle: contact.jobTitle ?? '' }
}

const blank = (value) => !String(value ?? '').trim()

/**
 * What choosing a contact does to the chat's snapshot fields:
 *   fill:    values for the empty fields (applied right away);
 *   replace: values that differ from fields already filled in (offered,
 *            never applied without the user's click, so an older chat keeps
 *            what was recorded at the meeting).
 */
export function snapshotChanges(values, snapshot) {
  const fill = {}
  const replace = {}
  for (const field of SNAPSHOT_FIELDS) {
    const next = snapshot[field]
    if (blank(next)) continue
    if (blank(values[field])) fill[field] = next
    else if (values[field].trim() !== next.trim()) replace[field] = next
  }
  return { fill, replace }
}

/** New-contact values from a coffee chat's snapshot (FR-CM-10). */
export function contactDefaultsFromChat(chat) {
  return {
    name: chat.contactName ?? '',
    companyName: chat.company ?? '',
    jobTitle: chat.jobTitle ?? '',
    ...(chat.companyId ? { companyId: chat.companyId } : {}),
  }
}

/** A contact whose name is similar to the chat's contact name, when the chat has no contact yet. */
export function suggestContactForChat(workspace, chat) {
  if (chat.contactId || blank(chat.contactName)) return null
  return findSimilarContacts(workspace, chat.contactName)[0] ?? null
}

/* ------------------------------------------------------------------ */
/* From a Career Inbox item (FR-CM-07)                                 */
/* ------------------------------------------------------------------ */

const isLinkedIn = (url) => {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return host === 'linkedin.com' || host.endsWith('.linkedin.com')
  } catch {
    return false
  }
}

/**
 * New-contact values from an inbox item: its text goes to Notes; a LinkedIn
 * URL goes to LinkedIn URL, any other URL to Personal website. The name is
 * left for the user to type (nothing is extracted from the text).
 */
export function contactDefaultsFromInbox(item) {
  const defaults = { notes: item.content ?? '' }
  if (item.url) defaults[isLinkedIn(item.url) ? 'linkedinUrl' : 'personalWebsite'] = item.url
  return defaults
}

/* ------------------------------------------------------------------ */
/* "Create Contact" from a chat: the second write (link)               */
/* ------------------------------------------------------------------ */

/**
 * Links a chat to a contact. `update(collection, id, changes)` is the
 * workspace update (it returns { ok } or { ok: false, notFound?, message? }).
 * @returns {{ status: 'linked' } | { status: 'gone' } | { status: 'failed', message: string }}
 */
export function linkChatToContact(update, chatId, contactId) {
  const result = update('coffeeChats', chatId, { contactId })
  if (result.ok) return { status: 'linked' }
  if (result.notFound) return { status: 'gone' }
  return { status: 'failed', message: result.message ?? result.errors?.[0]?.message ?? '' }
}

/**
 * The contact created from this chat whose link failed, while that still
 * applies: the contact exists and the chat is not linked to it. Retrying uses
 * this contact's id, so no second contact is created.
 */
export function pendingContactLink(workspace, chat, pendingId) {
  if (!pendingId || chat.contactId === pendingId) return null
  return workspace.contacts.find((contact) => contact.id === pendingId) ?? null
}
