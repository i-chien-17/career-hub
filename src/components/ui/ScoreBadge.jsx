import { formatScore } from '../../selectors/evaluation.js'

/**
 * Priority score (0–100) or "Not evaluated". The visible number is paired
 * with an accessible name so it is never read as a bare number.
 */
export default function ScoreBadge({ score, size = 'md' }) {
  if (score === null || score === undefined) {
    return <span className="score-badge score-badge--none">Not evaluated</span>
  }
  const label = formatScore(score)
  return (
    <span className={`score-badge score-badge--${size}`} aria-label={`Priority score ${label} out of 100`}>
      <span aria-hidden="true">{label}</span>
    </span>
  )
}
