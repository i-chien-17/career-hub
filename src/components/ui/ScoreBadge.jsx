import { formatScore } from '../../selectors/evaluation.js'
import { t } from '../../i18n/index.js'

/**
 * Priority score (0–100) or "Not evaluated". The visible number is paired
 * with an accessible name so it is never read as a bare number.
 */
export default function ScoreBadge({ score, size = 'md' }) {
  if (score === null || score === undefined) {
    return <span className="score-badge score-badge--none">{t('common.notEvaluated')}</span>
  }
  const label = formatScore(score)
  return (
    <span className={`score-badge score-badge--${size}`} aria-label={t('common.priorityScoreAria', { score: label })}>
      <span aria-hidden="true">{label}</span>
    </span>
  )
}
