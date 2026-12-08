/**
 * Review logic (pure): publishing copy (02 §B7.1), list query, filtering.
 */
import {
  INTERVIEW_FORMATS,
  PUBLISH_STATUSES,
  REVIEW_INTERVIEW_ONLY_FIELDS,
  REVIEW_TYPES,
  REVIEW_WORK_ONLY_FIELDS,
  getLabel,
} from '../data/schema.js'
import { compareDateStrings } from '../utils/date.js'
import { formatDate } from '../utils/format.js'

const hasText = (value) => typeof value === 'string' && value.trim() !== ''

/** "Harborview Consulting · Business Analyst Intern" (position optional). */
export function reviewTitle(review) {
  return [review.company, review.position].filter(hasText).join(' · ')
}

/** "Interview · Round 2 · Technical" style summary for lists. */
export function describeInterviewStage(review) {
  const parts = []
  if (review.round) parts.push(`Round ${review.round}`)
  if (hasText(review.stage)) parts.push(review.stage.trim())
  return parts.join(' · ')
}

/**
 * Plain-text copy for publishing, generated from the saved review (02 §B7.1).
 * Includes only non-empty fields, in the specified order. Never includes
 * tags, opportunityId, publish fields, or system fields. Pure: the review
 * is not modified.
 */
export function buildPublishingCopy(review) {
  const isInterview = review.type === 'interview'
  const heading = `${isInterview ? 'Interview Review' : 'Work Review'} — ${reviewTitle(review)}`
  const sections = []
  const line = (label, value) => {
    if (hasText(value)) sections.push(`${label}: ${value.trim()}`)
  }
  const block = (label, value) => {
    if (hasText(value)) sections.push(`${label}\n${value.trim()}`)
  }

  if (isInterview) {
    line('Date', formatDate(review.date))
    line('Stage / Round', [review.stage?.trim(), review.round ? `Round ${review.round}` : ''].filter(Boolean).join(' / '))
    line('Format', review.format ? getLabel(INTERVIEW_FORMATS, review.format) : '')
    block('Process', review.process)
    const questions = (review.questions ?? []).filter(hasText)
    if (questions.length) {
      sections.push(`Questions\n${questions.map((q, i) => `${i + 1}. ${q.trim()}`).join('\n')}`)
    }
  } else {
    line('Work Period', review.workPeriod)
    block('Work Experience', review.roleDescription)
  }
  block('Highlights', review.highlights)
  block('Reflection', review.reflection)
  block('Advice', review.advice)

  return [heading, ...sections].join('\n\n')
}

/* ---------------- type change (02 §B7: inapplicable fields are cleared on save) ---------------- */

/** Form labels for type-specific fields, in form order. */
const TYPE_ONLY_FIELD_LABELS = {
  opportunityId: 'Related opportunity',
  stage: 'Stage',
  round: 'Round',
  format: 'Format',
  process: 'Process',
  questions: 'Questions',
  workPeriod: 'Work period',
  roleDescription: 'Work experience',
}

const hasValue = (value) => {
  if (Array.isArray(value)) return value.some((item) => hasText(String(item ?? '')))
  if (typeof value === 'string') return hasText(value)
  return value !== null && value !== undefined
}

/**
 * Fields of the *other* review type that contain data and will therefore be
 * removed when the review is saved as `input.type`. Works for new and existing
 * reviews (it looks at the form's current input, not the saved record).
 * No type selected yet → nothing is removed.
 * @returns {{ field: string, label: string }[]}
 */
export function findDiscardedFields(input) {
  const fields =
    input.type === 'work' ? REVIEW_INTERVIEW_ONLY_FIELDS : input.type === 'interview' ? REVIEW_WORK_ONLY_FIELDS : []
  return fields.filter((field) => hasValue(input[field])).map((field) => ({ field, label: TYPE_ONLY_FIELD_LABELS[field] }))
}

/* ---------------- list query (03 §3.4: filter by type, company, date) ---------------- */

export const REVIEW_DATE_FILTERS = [
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '90d', label: 'Last 90 days', days: 90 },
  { value: '365d', label: 'Last 12 months', days: 365 },
]

export const DEFAULT_REVIEW_QUERY = { type: '', company: '', date: '', publish: '' }

const VALID = {
  type: new Set(REVIEW_TYPES.map((t) => t.value)),
  date: new Set(REVIEW_DATE_FILTERS.map((d) => d.value)),
  publish: new Set(PUBLISH_STATUSES.map((s) => s.value)),
}

/** Reads review filters from URL params (prefixed to share the Experience Hub URL). */
export function parseReviewQuery(params) {
  const query = { ...DEFAULT_REVIEW_QUERY, company: params.get('company') ?? '' }
  for (const key of ['type', 'date', 'publish']) {
    const value = params.get(key)
    if (value && VALID[key].has(value)) query[key] = value
  }
  return query
}

/** Company names for the company filter: unique (case-insensitive), sorted. */
export function listReviewCompanies(reviews) {
  const byKey = new Map()
  for (const review of reviews) {
    const name = review.company.trim()
    const key = name.toLocaleLowerCase()
    if (!byKey.has(key)) byKey.set(key, name)
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
}

/**
 * @param {string} today "YYYY-MM-DD" — the date filter counts back from today (inclusive).
 * @param {(date: string, days: number) => string} addDays
 */
export function filterReviews(reviews, query, today, addDays) {
  const filter = REVIEW_DATE_FILTERS.find((d) => d.value === query.date)
  const from = filter ? addDays(today, -filter.days) : null
  const company = query.company.trim().toLocaleLowerCase()

  return reviews.filter((review) => {
    if (query.type && review.type !== query.type) return false
    if (company && review.company.trim().toLocaleLowerCase() !== company) return false
    if (query.publish && review.publishStatus !== query.publish) return false
    if (from && compareDateStrings(review.date, from) < 0) return false
    return true
  })
}

/** Newest review date first; ties → most recently updated. */
export function sortReviews(reviews) {
  return [...reviews].sort((a, b) => compareDateStrings(b.date, a.date) || b.updatedAt.localeCompare(a.updatedAt))
}
