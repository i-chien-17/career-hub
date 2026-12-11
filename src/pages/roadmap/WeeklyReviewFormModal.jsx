import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { ROADMAP_ACTION_STATUSES, getLabel } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { reviewForWeek, weekActionSummary, weekRange, weekStartOf } from '../../selectors/weeklyReviews.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday, isValidDateString } from '../../utils/date.js'
import { formatDate } from '../../utils/format.js'
import { t } from '../../i18n/index.js'

/** Text fields with their PDCA prompt (FR-RM-10, FR-RM-11). */
const FIELDS = ['accomplishments', 'unfinished', 'blockers', 'nextFocus', 'notes']

/**
 * Add / edit a Weekly Review (V0.4 §4.6.5). Render only while open.
 * Any day picked moves to that week's Monday. The week's completed, due,
 * and blocked actions are listed for reference only; nothing is copied in.
 */
export default function WeeklyReviewFormModal({ record, onClose, onSaved }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('weeklyReviews')
  const form = useRecordForm('weeklyReviews', record, { defaults: { weekStart: weekStartOf(getLocalToday()) } })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const valid = isValidDateString(values.weekStart)
  const range = valid ? weekRange(values.weekStart) : null
  const existing = valid ? reviewForWeek(workspace, values.weekStart, record?.id) : null
  const summary = weekActionSummary(workspace, values.weekStart)

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  const weekBinding = bind('weekStart')

  return (
    <RecordFormModal
      open
      title={t(editing ? 'weeklyReview.edit' : 'weeklyReview.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t('weeklyReview.form.weekSection')}</legend>
        <div className="form-grid">
          <FormField
            label={t('fields.weeklyReviews.weekStart')}
            required
            hint={
              existing ? (
                <span role="status">{t('weeklyReview.form.exists')}</span>
              ) : range ? (
                t('weeklyReview.form.weekHint', { start: formatDate(range.start), end: formatDate(range.end) })
              ) : undefined
            }
            error={errors.weekStart}
            className="form-field--wide"
          >
            <input
              className="input"
              type="date"
              {...weekBinding}
              onChange={(event) => {
                const value = event.target.value
                setField('weekStart', isValidDateString(value) ? weekStartOf(value) : value)
              }}
            />
          </FormField>
        </div>
      </fieldset>

      {valid && <WeekReference summary={summary} />}

      <fieldset className="form-section">
        <legend className="form-section-title">{t('weeklyReview.form.reviewSection')}</legend>
        <p className="form-hint">{t('weeklyReview.form.pdca')}</p>
        <div className="form-grid">
          {FIELDS.map((field) => (
            <FormField
              key={field}
              label={t(field === 'notes' ? 'fields.common.notes' : `fields.weeklyReviews.${field}`)}
              hint={t(`weeklyReview.form.prompts.${field}`)}
              error={errors[field]}
              className="form-field--wide"
            >
              <textarea className="textarea" rows={3} {...bind(field)} />
            </FormField>
          ))}
        </div>
      </fieldset>
    </RecordFormModal>
  )
}

/** This week's actions, for reference while writing (not saved). */
function WeekReference({ summary }) {
  const groups = [
    ['completed', summary.completed],
    ['due', summary.due],
    ['blocked', summary.blocked],
  ]
  return (
    <section className="form-section week-reference" aria-labelledby="week-reference-title">
      <h3 id="week-reference-title" className="form-section-title">
        {t('weeklyReview.reference.title')}
      </h3>
      <p className="form-hint">{t('weeklyReview.reference.note')}</p>
      {groups.map(([key, items]) => (
        <div key={key} className="week-reference-group">
          <h4 className="subsection-title">
            {t(`weeklyReview.reference.${key}`, { count: items.length })}
            {key === 'completed' && summary.completedHours > 0 && (
              <span className="section-title-meta">{t('weeklyReview.reference.hours', { count: summary.completedHours })}</span>
            )}
          </h4>
          {items.length === 0 ? (
            <p className="text-muted">{t('weeklyReview.reference.none')}</p>
          ) : (
            <ul className="week-reference-list">
              {items.map(({ action, goal, milestone }) => (
                <li key={action.id}>
                  <span>{action.title}</span>
                  <span className="text-muted">
                    {[
                      goal && milestone ? `${goal.title} › ${milestone.title}` : null,
                      key === 'due' && action.dueDate ? t('roadmap.dueOn', { date: formatDate(action.dueDate) }) : null,
                      key === 'due' ? getLabel(ROADMAP_ACTION_STATUSES, action.status) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  )
}
