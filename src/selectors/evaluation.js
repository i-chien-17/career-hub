/**
 * Opportunity evaluation logic (pure), 04 §3.1:
 *   Priority Score = Σ (rating / 5 × weight), weights in whole percent summing to 100.
 * Scores are derived on every render from ratings + the workspace weights;
 * nothing here is stored. A score is a personal priority, not a chance of an
 * offer, and it is always shown next to — never merged with — the deadline.
 */
import { isEvaluationComplete } from '../data/evaluation.js'
import { DEFAULT_EVALUATION_WEIGHTS, EVALUATION_DIMENSIONS, RATING_MAX, STATUS_GROUPS } from '../data/schema.js'
import { compareDateStrings } from '../utils/date.js'

/** The workspace's weights, or the defaults when a workspace has none. */
export const weightsOf = (workspace) => workspace?.settings?.opportunityEvaluationWeights ?? DEFAULT_EVALUATION_WEIGHTS

/** Sum of the five weights (any numbers; non-numbers count as 0). */
export function weightsTotal(weights) {
  return EVALUATION_DIMENSIONS.reduce((sum, { key }) => sum + (Number.isFinite(weights?.[key]) ? weights[key] : 0), 0)
}

/**
 * @returns {number | null} score with full precision (20–100 for valid
 *   weights), or null when the evaluation is incomplete ("Not evaluated").
 */
export function computePriorityScore(opportunity, weights) {
  if (!isEvaluationComplete(opportunity)) return null
  return EVALUATION_DIMENSIONS.reduce((sum, { key, field }) => sum + (opportunity[field] / RATING_MAX) * weights[key], 0)
}

/** 78 → "78", 78.25 → "78.3"; display only, the score keeps its precision. */
export function formatScore(score) {
  if (score === null || score === undefined) return ''
  const rounded = Math.round(score * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

/** Number of rated dimensions (0–5). */
export function countRated(opportunity) {
  return EVALUATION_DIMENSIONS.filter(({ field }) => Number.isInteger(opportunity?.[field])).length
}

/**
 * Per-dimension breakdown for forms and the detail page.
 * counted: false when the weight is 0% — the rating is kept but has no effect.
 */
export function describeDimensions(opportunity, weights) {
  return EVALUATION_DIMENSIONS.map((dimension) => {
    const rating = Number.isInteger(opportunity?.[dimension.field]) ? opportunity[dimension.field] : null
    const weight = weights[dimension.key]
    return {
      ...dimension,
      rating,
      weight,
      counted: weight > 0,
      points: rating === null ? null : (rating / RATING_MAX) * weight,
    }
  })
}

/**
 * Highest score first; not-evaluated opportunities last. Ties: soonest
 * deadline first (no deadline last), then most recently updated.
 */
export function compareByScore(a, b, weights) {
  const scoreA = computePriorityScore(a, weights)
  const scoreB = computePriorityScore(b, weights)
  if (scoreA === null && scoreB !== null) return 1
  if (scoreB === null && scoreA !== null) return -1
  if (scoreA !== null && scoreB !== null && scoreA !== scoreB) return scoreB - scoreA
  if (a.deadline && b.deadline) {
    const byDeadline = compareDateStrings(a.deadline, b.deadline)
    if (byDeadline) return byDeadline
  } else if (a.deadline || b.deadline) {
    return a.deadline ? -1 : 1
  }
  return b.updatedAt.localeCompare(a.updatedAt)
}

/**
 * Dashboard "Top Priorities" (D3): evaluated opportunities whose status is
 * not terminal, by score. notEvaluated counts open opportunities without a
 * complete evaluation.
 * @returns {{ items: { opportunity: object, score: number }[], notEvaluated: number, total: number }}
 */
export function getTopPriorities(opportunities, weights, limit) {
  const open = opportunities.filter((o) => STATUS_GROUPS.open.statuses.includes(o.status))
  const evaluated = open.filter(isEvaluationComplete).sort((a, b) => compareByScore(a, b, weights))
  return {
    items: evaluated.slice(0, limit).map((opportunity) => ({ opportunity, score: computePriorityScore(opportunity, weights) })),
    notEvaluated: open.length - evaluated.length,
    total: evaluated.length,
  }
}
