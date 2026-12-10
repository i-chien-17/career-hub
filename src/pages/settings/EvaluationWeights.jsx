import { AlertCircle, CheckCircle2, Gauge, RotateCcw } from 'lucide-react'
import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import { DEFAULT_EVALUATION_WEIGHTS, EVALUATION_DIMENSIONS } from '../../data/schema.js'
import { validateEvaluationWeights } from '../../data/validators.js'
import { localizeError } from '../../i18n/errors.js'
import Rich from '../../i18n/Rich.jsx'
import { weightsOf, weightsTotal } from '../../selectors/evaluation.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

const toForm = (weights) => Object.fromEntries(EVALUATION_DIMENSIONS.map(({ key }) => [key, String(weights[key])]))

/** '' or non-numbers stay as given so validation can name them. */
function fromForm(form) {
  return Object.fromEntries(
    EVALUATION_DIMENSIONS.map(({ key }) => {
      const raw = form[key].trim()
      return [key, /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw]
    }),
  )
}

/**
 * Settings → Opportunity evaluation weights (04 §3.1, D2, D11). Weights belong
 * to the active workspace; whole percent, 0 allowed, total exactly 100.
 * Restore Defaults fills the defaults; Save applies them.
 * When the saved weights change elsewhere (another tab, workspace switch,
 * import, Demo reset), the form shows the new values.
 */
export default function EvaluationWeights() {
  const { workspace, active, updateEvaluationWeights } = useWorkspace()
  const { showToast } = useToast()
  const saved = weightsOf(workspace)
  const [form, setForm] = useState(() => toForm(saved))
  const [showErrors, setShowErrors] = useState(false)

  // Adjust state while rendering when the saved weights change (no remount, focus is kept).
  const savedKey = `${active}:${JSON.stringify(saved)}`
  const [shownKey, setShownKey] = useState(savedKey)
  if (shownKey !== savedKey) {
    setShownKey(savedKey)
    setForm(toForm(saved))
    setShowErrors(false)
  }
  const totalId = useId()

  const weights = fromForm(form)
  const errors = validateEvaluationWeights(weights)
  const errorFor = (key) => {
    const error = errors.find((e) => e.field === key)
    return error ? localizeError(error) : undefined
  }
  const total = weightsTotal(weights)
  const dirty = EVALUATION_DIMENSIONS.some(({ key }) => weights[key] !== saved[key])
  const isDefault = EVALUATION_DIMENSIONS.every(({ key }) => weights[key] === DEFAULT_EVALUATION_WEIGHTS[key])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (errors.length) {
      setShowErrors(true)
      return
    }
    if (!dirty) {
      showToast({ message: t('settings.weights.noChanges') })
      return
    }
    const result = updateEvaluationWeights(weights)
    if (result.ok) showToast({ message: result.changed ? t('settings.weights.saved') : t('settings.weights.noChanges') })
    else if (result.message) showToast({ type: 'error', message: result.message })
  }

  return (
    <section className="card settings-section" aria-labelledby="evaluation-weights" id="evaluation-weights-section">
      <h2 id="evaluation-weights" className="section-title">
        <Gauge size={18} aria-hidden="true" />
        {t('settings.weights.title')}
      </h2>
      <p className="settings-note">
        <Rich
          text={t('settings.weights.note')}
          values={{ workspace: <strong>{t(active === 'demo' ? 'workspace.demo' : 'workspace.personal')}</strong> }}
        />
      </p>

      <form className="weights-form" noValidate onSubmit={handleSubmit} aria-describedby={totalId}>
        <div className="weights-grid">
          {EVALUATION_DIMENSIONS.map(({ key, label, description }) => {
            const error = showErrors ? errorFor(key) : undefined
            const inputId = `weight-${key}`
            return (
              <div key={key} className="weight-field">
                <label htmlFor={inputId} className="weight-label">
                  {label}
                </label>
                <span id={`${inputId}-hint`} className="form-hint">
                  {description}
                </span>
                <div className="weight-input">
                  <input
                    id={inputId}
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="100"
                    step="1"
                    value={form[key]}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={`${inputId}-hint${error ? ` ${inputId}-error` : ''}`}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  />
                  <span aria-hidden="true">%</span>
                </div>
                {error && (
                  <p id={`${inputId}-error`} className="form-error">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{error}</span>
                  </p>
                )}
              </div>
            )
          })}
        </div>

        <div className="weights-footer">
          <p id={totalId} className={`weights-total${total === 100 ? ' weights-total--ok' : ' weights-total--off'}`} role="status">
            {total === 100 ? <CheckCircle2 size={16} aria-hidden="true" /> : <AlertCircle size={16} aria-hidden="true" />}
            {t('settings.weights.total', { total })}
            {total === 100 ? '' : ` ${t('settings.weights.mustBe100')}`}
          </p>
          <div className="weights-actions">
            <Button type="button" icon={RotateCcw} disabled={isDefault} onClick={() => setForm(toForm(DEFAULT_EVALUATION_WEIGHTS))}>
              {t('settings.weights.restore')}
            </Button>
            {/* Stays enabled so focus is kept after saving; unchanged weights show "No changes to save." */}
            <Button type="submit" variant="primary">
              {t('settings.weights.save')}
            </Button>
          </div>
        </div>
        {showErrors && errorFor('total') && (
          <p className="form-error">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{errorFor('total')}</span>
          </p>
        )}
      </form>
    </section>
  )
}
