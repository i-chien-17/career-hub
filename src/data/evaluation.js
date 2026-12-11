/**
 * Opportunity evaluation rules shared by the data layer and later selectors
 * (04 §3.1; decisions D12: an evaluation is complete only when all five
 * dimensions are rated, whatever their weights).
 */
import { RATING_FIELDS } from './schema.js'

/** True when every rating field holds a rating (validity is checked by the validators). */
export function isEvaluationComplete(opportunity) {
  return RATING_FIELDS.every((field) => Number.isInteger(opportunity?.[field]))
}

/** True when any rating differs between two versions of an opportunity. */
export function ratingsChanged(before, after) {
  return RATING_FIELDS.some((field) => (before?.[field] ?? null) !== (after?.[field] ?? null))
}

/**
 * evaluatedAt for a saved opportunity (a system field):
 *   - null while the evaluation is incomplete;
 *   - `now` when it becomes complete or any rating changes;
 *   - otherwise unchanged.
 * Changing weights never touches records, so it never changes evaluatedAt.
 * @param {object | null} existing the stored version, or null for a new record
 * @param {object} next the normalized new field values
 * @param {Date} now
 */
export function nextEvaluatedAt(existing, next, now) {
  if (!isEvaluationComplete(next)) return null
  const previous = existing?.evaluatedAt ?? null
  if (!previous || ratingsChanged(existing, next)) return now.toISOString()
  return previous
}

/**
 * completedAt for a saved Roadmap Action (V0.4 §4.6.2a, R1; a system field):
 *   - null while the status is not `completed` (leaving completed clears it);
 *   - `now` when the status becomes `completed` (again);
 *   - otherwise unchanged — including null for Actions completed before V0.4.
 * @param {object | null} existing the stored version, or null for a new record
 * @param {object} next the normalized new field values
 * @param {Date} now
 */
export function nextCompletedAt(existing, next, now) {
  if (next.status !== 'completed') return null
  if (existing?.status === 'completed') return existing.completedAt ?? null
  return now.toISOString()
}
