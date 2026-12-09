import { AlertCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import FormField from '../../components/ui/FormField.jsx'
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import { RATING_MAX, RATING_MIN } from '../../data/schema.js'
import { computePriorityScore, countRated, describeDimensions } from '../../selectors/evaluation.js'

const SCALE = Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, i) => String(RATING_MIN + i))

/** Form values hold ratings as '' or '1'–'5'; selectors need numbers. */
function toNumbers(values, dimensions) {
  const record = {}
  for (const { field } of dimensions) record[field] = /^[1-5]$/.test(values[field]) ? Number(values[field]) : null
  return record
}

/**
 * Evaluation part of the opportunity form (04 §3.1): five 1–5 ratings,
 * evaluation notes, and a live score with the workspace's current weights.
 * The score only appears once all five are rated (D12).
 */
export default function EvaluationFields({ values, errors, bind, setField, weights, onLeave }) {
  const dimensions = describeDimensions(null, weights)
  const ratings = toNumbers(values, dimensions)
  const score = computePriorityScore(ratings, weights)
  const rated = countRated(ratings)

  return (
    <>
      <p className="form-section-intro">
        Rate how much this opportunity is worth your time. The score is your own priority, not a chance of getting an offer.
      </p>

      <div className="rating-list">
        {dimensions.map(({ key, field, label, description, weight, counted }) => (
          <fieldset key={key} className="rating-field" aria-describedby={`${field}-hint`}>
            <legend className="rating-legend">
              {label}
              <span className={`rating-weight${counted ? '' : ' rating-weight--off'}`}>
                {counted ? `${weight}%` : 'Not counted (0%)'}
              </span>
            </legend>
            <p id={`${field}-hint`} className="form-hint">
              {description}
            </p>
            <div className="rating-scale">
              {SCALE.map((value) => (
                <label key={value} className="rating-option">
                  <input
                    type="radio"
                    name={field}
                    value={value}
                    checked={values[field] === value}
                    onChange={() => setField(field, value)}
                  />
                  <span>{value}</span>
                </label>
              ))}
              {values[field] !== '' && (
                <button type="button" className="rating-clear" onClick={() => setField(field, '')} aria-label={`Clear ${label} rating`}>
                  <X size={14} aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>
            {errors[field] && (
              <p className="form-error">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{errors[field]}</span>
              </p>
            )}
          </fieldset>
        ))}
      </div>

      <div className="score-preview" role="status">
        <ScoreBadge score={score} size="lg" />
        <p>
          {score === null
            ? `Rate all five dimensions to see the score (${rated} of 5 rated).`
            : 'Priority score with your current weights.'}{' '}
          <Link to="/settings#evaluation-weights" onClick={onLeave}>
            Adjust weights
          </Link>{' '}
          <span className="text-muted">(closes this form without saving)</span>
        </p>
      </div>

      <div className="form-grid">
        <FormField label="Evaluation notes" hint="Why you rated it this way." error={errors.evaluationNotes} className="form-field--wide">
          <textarea className="textarea" rows={3} {...bind('evaluationNotes')} />
        </FormField>
      </div>
    </>
  )
}
