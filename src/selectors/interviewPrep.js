/**
 * Interview Preparation (V0.4 F04, §4.4; D4). Pure helpers for the list page
 * (FR-IP-02), the opportunity snapshot (FR-IP-01), progress, and the
 * interview reviews shown on a preparation (FR-IP-09). No AI (FR-IP-10 is P7).
 */
import { INTERVIEW_PREP_STATUSES } from '../data/schema.js'
import { option, t } from '../i18n/index.js'
import { compareDateStrings } from '../utils/date.js'
import { doneCount, sortedItems } from './orderedItems.js'

export const prepHref = (id) => `/interview-prep/${id}`
export const PREP_LIST_HREF = '/interview-prep'

/* ------------------------------------------------------------------ */
/* Opportunity snapshot (FR-IP-01)                                     */
/* ------------------------------------------------------------------ */

const SNAPSHOT_FIELDS = ['company', 'position']
const blank = (value) => !String(value ?? '').trim()

/** { company, position } of an opportunity, as copied onto a preparation. */
export const snapshotFromOpportunity = (opportunity) => ({ company: opportunity.company ?? '', position: opportunity.position ?? '' })

/**
 * What choosing `opportunity` would change on the form:
 * fill: empty fields that can be filled; replace: fields holding something
 * else (changed only when the user asks).
 */
export function prepSnapshotChanges(values, opportunity) {
  const fill = {}
  const replace = {}
  if (!opportunity) return { fill, replace }
  const snapshot = snapshotFromOpportunity(opportunity)
  for (const field of SNAPSHOT_FIELDS) {
    const next = snapshot[field]
    if (blank(next)) continue
    if (blank(values[field])) fill[field] = next
    else if (values[field].trim() !== next.trim()) replace[field] = next
  }
  return { fill, replace }
}

/** Suggested title for a preparation of `opportunity`. */
export const defaultPrepTitle = (opportunity) => t('interviewPrep.defaultTitle', { company: opportunity.company, position: opportunity.position })

/** New-preparation values from an opportunity's page (FR-IP-01). */
export const prepDefaultsFromOpportunity = (opportunity) => ({
  opportunityId: opportunity.id,
  ...snapshotFromOpportunity(opportunity),
  title: defaultPrepTitle(opportunity),
})

/** Company and position shown for a preparation (its snapshot, else the linked opportunity). */
export function prepSubtitle(workspace, prep) {
  const opportunity = prep.opportunityId ? workspace.opportunities.find((o) => o.id === prep.opportunityId) : null
  const company = prep.company || opportunity?.company || ''
  const position = prep.position || opportunity?.position || ''
  return [company, position].filter(Boolean).join(' · ')
}

/* ------------------------------------------------------------------ */
/* Progress                                                            */
/* ------------------------------------------------------------------ */

/** { answered, questions, done, total } — answer drafts written, checklist ticked. */
export function prepProgress(prep) {
  const questions = prep.questions ?? []
  return {
    answered: questions.filter((q) => !blank(q.answerDraft)).length,
    questions: questions.length,
    ...doneCount(prep.checklist),
  }
}

export const prepQuestions = (prep) => sortedItems(prep.questions)

/* ------------------------------------------------------------------ */
/* Related records                                                     */
/* ------------------------------------------------------------------ */

/** Link fields of a preparation and the collection each one points to (FR-IP-08). */
export const PREP_LINKS = [
  ['knowledgeIds', 'knowledgeItems'],
  ['internshipIds', 'internships'],
  ['projectIds', 'projects'],
  ['coffeeChatIds', 'coffeeChats'],
]

const byUpdated = (a, b) => b.updatedAt.localeCompare(a.updatedAt)

/** Preparations linked to an opportunity, most recently updated first. */
export const prepsForOpportunity = (workspace, opportunityId) =>
  workspace.interviewPreparations.filter((prep) => prep.opportunityId === opportunityId).sort(byUpdated)

/** Interview reviews of the preparation's opportunity, latest first (FR-IP-09). None without an opportunity. */
export function interviewReviewsForPrep(workspace, prep) {
  if (!prep.opportunityId) return []
  return workspace.reviews
    .filter((review) => review.type === 'interview' && review.opportunityId === prep.opportunityId)
    .sort((a, b) => compareDateStrings(b.date, a.date))
}

/* ------------------------------------------------------------------ */
/* List page: query, filter, sort (FR-IP-02)                           */
/* ------------------------------------------------------------------ */

export const PREP_SORT_OPTIONS = [
  option('updated', 'lists.sort.updated'),
  option('added', 'lists.sort.added'),
  option('title', 'lists.sort.title'),
]

export const DEFAULT_PREP_QUERY = { q: '', status: '', sort: 'updated' }
const SORTS = new Set(['updated', 'added', 'title'])
const STATUSES = new Set(INTERVIEW_PREP_STATUSES.map((s) => s.value))

export function parsePrepQuery(params) {
  const query = { ...DEFAULT_PREP_QUERY }
  const q = params.get('q') ?? ''
  query.q = q.trim() === '' ? '' : q
  const status = params.get('status')
  if (status && STATUSES.has(status)) query.status = status
  const sort = params.get('sort')
  if (sort && SORTS.has(sort)) query.sort = sort
  return query
}

export function toPrepSearchParams(query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value && value !== DEFAULT_PREP_QUERY[key]) params.set(key, value)
  }
  return params
}

export const hasActivePrepFilters = (query) => Boolean(query.q.trim() || query.status)

const lower = (value) => String(value ?? '').toLocaleLowerCase()

/**
 * Search covers title, company, position (snapshot or linked opportunity),
 * research notes, skill gaps, and question texts; every term must match.
 */
export function filterPreps(workspace, preps, query) {
  const terms = lower(query.q.trim()).split(/\s+/).filter(Boolean)
  return preps.filter((prep) => {
    if (query.status && prep.status !== query.status) return false
    if (!terms.length) return true
    const haystack = lower(
      [prep.title, prepSubtitle(workspace, prep), prep.companyResearch, prep.roleResearch, prep.skillGaps, ...(prep.questions ?? []).map((q) => q.question)]
        .filter(Boolean)
        .join(' \n '),
    )
    return terms.every((term) => haystack.includes(term))
  })
}

export function sortPreps(preps, sort) {
  switch (sort) {
    case 'added':
      return [...preps].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'title':
      return [...preps].sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
    default:
      return [...preps].sort(byUpdated)
  }
}

/** Number of preparations per status value. */
export function countPrepStatuses(preps) {
  const counts = Object.fromEntries(INTERVIEW_PREP_STATUSES.map((s) => [s.value, 0]))
  for (const prep of preps) counts[prep.status] = (counts[prep.status] ?? 0) + 1
  return counts
}
