import { AlertCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import FormField from '../../components/ui/FormField.jsx'
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import { RATING_MAX, RATING_MIN } from '../../data/schema.js'
import { computePriorityScore, countRated, describeDimensions } from '../../selectors/evaluation.js'
import { t } from '../../i18n/index.js'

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
        {t('evaluationUi.intro')}
      </p>

      <div className="rating-list">
        {dimensions.map(({ key, field, label, description, weight, counted }) => (
          <fieldset key={key} className="rating-field" aria-describedby={`${field}-hint`}>
            <legend className="rating-legend">
              {label}
              <span className={`rating-weight${counted ? '' : ' rating-weight--off'}`}>
                {counted ? t('evaluationUi.weightPercent', { weight }) : t('evaluationUi.notCountedPercent')}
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
                <button type="button" className="rating-clear" onClick={() => setField(field, '')} aria-label={t('evaluationUi.clearRating', { label })}>
                  <X size={14} aria-hidden="true" />
                  {t('evaluationUi.clear')}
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
            ? t('evaluationUi.rateAll', { rated })
            : t('evaluationUi.withWeights')}{' '}
          <Link to="/settings#evaluation-weights" onClick={onLeave}>
            {t('evaluationUi.adjustWeights')}
          </Link>{' '}
          <span className="text-muted">{t('forms.closesWithoutSaving')}</span>
        </p>
      </div>

      <div className="form-grid">
        <FormField
          label={t('fields.opportunities.evaluationNotes')}
          hint={t('evaluationUi.notesHint')} error={errors.evaluationNotes} className="form-field--wide">
          <textarea className="textarea" rows={3} {...bind('evaluationNotes')} />
        </FormField>
      </div>
    </>
  )
}
