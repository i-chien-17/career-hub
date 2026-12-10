import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { ROADMAP_STATUSES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

/** Per-level settings. sortOrder is never edited here: the data layer manages it. */
const LEVELS = {
  roadmapGoals: { prefix: 'Goal', section: 'goalSection', titleHint: 'goalTitleHint', dateField: 'targetDate' },
  roadmapMilestones: {
    prefix: 'Milestone',
    section: 'milestoneSection',
    titleHint: 'milestoneTitleHint',
    dateField: 'targetDate',
    parentField: 'goalId',
  },
  roadmapActions: {
    prefix: 'Action',
    section: 'actionSection',
    titleHint: 'actionTitleHint',
    dateField: 'dueDate',
    parentField: 'milestoneId',
  },
}

/**
 * Add / edit a goal, milestone, or action (V0.3 §3.3). Render only while open.
 * parentId: the goal (for a new milestone) or milestone (for a new action).
 * The parent (goal / milestone) is fixed: it is set on create and not editable.
 */
export default function RoadmapFormModal({ collection, record, parentId, onSaved, onClose }) {
  const level = LEVELS[collection]
  const save = useSaveRecord(collection)
  const defaults = level.parentField && parentId ? { [level.parentField]: parentId } : {}
  const form = useRecordForm(collection, record, { defaults })
  const { bind, errors } = form
  const editing = Boolean(record)

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      title={t(`roadmap.${editing ? 'edit' : 'add'}${level.prefix}`)}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t(`roadmap.form.${level.section}`)}</legend>
        <div className="form-grid">
          <FormField
            label={t(`fields.${collection}.title`)}
            required
            hint={t(`roadmap.form.${level.titleHint}`)}
            error={errors.title}
            className="form-field--wide"
          >
            <input className="input" autoComplete="off" {...bind('title')} />
          </FormField>
          <FormField label={t('fields.common.status')} error={errors.status}>
            <select className="select" {...bind('status')}>
              {ROADMAP_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t(`fields.${collection}.${level.dateField}`)} error={errors[level.dateField]}>
            <input className="input" type="date" {...bind(level.dateField)} />
          </FormField>
          <FormField label={t(`fields.${collection}.description`)} error={errors.description} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('description')} />
          </FormField>
          {collection === 'roadmapGoals' && (
            <FormField
              label={t('fields.roadmapGoals.notes')}
              hint={t('roadmap.form.notesHint')}
              error={errors.notes}
              className="form-field--wide"
            >
              <textarea className="textarea" rows={3} {...bind('notes')} />
            </FormField>
          )}
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
