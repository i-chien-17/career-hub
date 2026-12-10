import { Gauge, Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import { RATING_MAX } from '../../data/schema.js'
import { computePriorityScore, countRated, describeDimensions, formatScore } from '../../selectors/evaluation.js'
import { formatTimestamp } from '../../utils/format.js'
import { t } from '../../i18n/index.js'

/**
 * Opportunity detail: priority score, the five ratings with their current
 * weights, evaluation notes, and when it was last evaluated (04 §3.1).
 */
export default function EvaluationSection({ opportunity, weights, onEvaluate }) {
  const score = computePriorityScore(opportunity, weights)
  const rated = countRated(opportunity)
  const dimensions = describeDimensions(opportunity, weights)

  return (
    <section className="card detail-section" aria-labelledby="evaluation-info">
      <div className="section-heading-row">
        <h2 id="evaluation-info" className="section-title">
          {t('opportunities.form.evaluation')}
        </h2>
        {rated > 0 && (
          <Button size="sm" icon={Pencil} onClick={onEvaluate}>
            {t('evaluationUi.editEvaluation')}
          </Button>
        )}
      </div>

      {rated === 0 ? (
        <EmptyState
          compact
          icon={Gauge}
          title={t('common.notEvaluated')}
          description={t('evaluationUi.notEvaluatedText')}
          action={<Button onClick={onEvaluate}>{t('evaluationUi.evaluate')}</Button>}
        />
      ) : (
        <>
          <div className="evaluation-summary">
            <ScoreBadge score={score} size="lg" />
            <p className="text-muted">
              {score === null
                ? t('evaluationUi.partlyRated', { rated })
                : t('evaluationUi.evaluatedOn', { date: formatTimestamp(opportunity.evaluatedAt) })}
            </p>
          </div>

          <table className="evaluation-table">
            <caption className="visually-hidden">{t('evaluationUi.tableCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('evaluationUi.dimension')}</th>
                <th scope="col">{t('evaluationUi.rating')}</th>
                <th scope="col">{t('evaluationUi.weight')}</th>
                <th scope="col">{t('evaluationUi.points')}</th>
              </tr>
            </thead>
            <tbody>
              {dimensions.map(({ key, label, rating, weight, counted, points }) => (
                <tr key={key} className={counted ? undefined : 'evaluation-row--off'}>
                  <th scope="row">{label}</th>
                  <td>
                    {rating === null ? (
                      <span className="text-muted">{t('evaluationUi.notRated')}</span>
                    ) : (
                      t('evaluationUi.ratingOutOf', { rating, max: RATING_MAX })
                    )}
                  </td>
                  <td>{counted ? t('evaluationUi.weightPercent', { weight }) : t('evaluationUi.notCounted')}</td>
                  <td>{points === null || !counted ? <span className="text-muted">—</span> : formatScore(points)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {opportunity.evaluationNotes && <p className="evaluation-notes">{opportunity.evaluationNotes}</p>}
          <p className="form-hint">
            {t('evaluationUi.disclaimer')} <Link to="/settings#evaluation-weights">{t('evaluationUi.adjustWeights')}</Link>
          </p>
        </>
      )}
    </section>
  )
}
