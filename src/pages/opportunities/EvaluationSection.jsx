import { Gauge, Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import { RATING_MAX } from '../../data/schema.js'
import { computePriorityScore, countRated, describeDimensions, formatScore } from '../../selectors/evaluation.js'
import { formatTimestamp } from '../../utils/format.js'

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
          Evaluation
        </h2>
        {rated > 0 && (
          <Button size="sm" icon={Pencil} onClick={onEvaluate}>
            Edit Evaluation
          </Button>
        )}
      </div>

      {rated === 0 ? (
        <EmptyState
          compact
          icon={Gauge}
          title="Not evaluated"
          description="Rate five dimensions from 1 to 5 to get a priority score you can compare across opportunities."
          action={<Button onClick={onEvaluate}>Evaluate</Button>}
        />
      ) : (
        <>
          <div className="evaluation-summary">
            <ScoreBadge score={score} size="lg" />
            <p className="text-muted">
              {score === null
                ? `${rated} of 5 dimensions rated. Rate all five to see the score.`
                : `Priority score with your current weights. Evaluated ${formatTimestamp(opportunity.evaluatedAt)}.`}
            </p>
          </div>

          <table className="evaluation-table">
            <caption className="visually-hidden">Ratings by dimension</caption>
            <thead>
              <tr>
                <th scope="col">Dimension</th>
                <th scope="col">Rating</th>
                <th scope="col">Weight</th>
                <th scope="col">Points</th>
              </tr>
            </thead>
            <tbody>
              {dimensions.map(({ key, label, rating, weight, counted, points }) => (
                <tr key={key} className={counted ? undefined : 'evaluation-row--off'}>
                  <th scope="row">{label}</th>
                  <td>{rating === null ? <span className="text-muted">Not rated</span> : `${rating} / ${RATING_MAX}`}</td>
                  <td>{counted ? `${weight}%` : 'Not counted'}</td>
                  <td>{points === null || !counted ? <span className="text-muted">—</span> : formatScore(points)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {opportunity.evaluationNotes && <p className="evaluation-notes">{opportunity.evaluationNotes}</p>}
          <p className="form-hint">
            The score is your own priority, not a chance of getting an offer. <Link to="/settings#evaluation-weights">Adjust weights</Link>
          </p>
        </>
      )}
    </section>
  )
}
