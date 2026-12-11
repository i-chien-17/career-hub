import { Link } from 'react-router-dom'
import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { ROADMAP_STATUSES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { existingActionsForFollowUp } from '../../selectors/coffeeChats.js'
import { actionPlace, milestoneChoices } from '../../selectors/roadmap.js'
import { useWorkspace } from '../../state/useWorkspace.js'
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
 *
 * fromChat (V0.4 FR-CH-12): a new action from a coffee chat follow-up.
 *   { coffeeChatId, title }: the user chooses the milestone here; the action
 *   records the chat as its source.
 */
export default function RoadmapFormModal({ collection, record, parentId, fromChat, onSaved, onClose }) {
  const { workspace } = useWorkspace()
  const level = LEVELS[collection]
  const save = useSaveRecord(collection)
  const defaults = {
    ...(level.parentField && parentId ? { [level.parentField]: parentId } : {}),
    ...(fromChat ? { coffeeChatId: fromChat.coffeeChatId, title: fromChat.title } : {}),
  }
  const form = useRecordForm(collection, record, { defaults })
  const { values, bind, errors } = form
  const editing = Boolean(record)
  const choosingMilestone = Boolean(fromChat) && !editing
  const milestones = choosingMilestone ? milestoneChoices(workspace) : []
  // Possible duplicates: actions from this chat with the same title (warned, not blocked).
  const existing = choosingMilestone ? existingActionsForFollowUp(workspace, fromChat.coffeeChatId, values.title) : []

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      title={choosingMilestone ? t('roadmap.form.fromChatTitle') : t(`roadmap.${editing ? 'edit' : 'add'}${level.prefix}`)}
      description={choosingMilestone ? `${t('forms.requiredNote')} ${t('roadmap.form.fromChatNote')}` : t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t(`roadmap.form.${level.section}`)}</legend>
        <div className="form-grid">
          {existing.length > 0 && (
            <div className="form-field form-field--wide entity-suggestion snapshot-diff" role="status">
              <p>{t('roadmap.form.fromChatExisting')}</p>
              <ul className="duplicate-actions">
                {existing.map((action) => {
                  const { goal, milestone } = actionPlace(workspace, action)
                  return <li key={action.id}>{[action.title, goal && milestone ? `${goal.title} › ${milestone.title}` : null].filter(Boolean).join(' · ')}</li>
                })}
              </ul>
            </div>
          )}
          {choosingMilestone &&
            (milestones.length ? (
              <FormField
                label={t('fields.roadmapActions.milestoneId')}
                required
                hint={t('roadmap.form.milestoneHint')}
                error={errors.milestoneId}
                className="form-field--wide"
              >
                <select className="select" {...bind('milestoneId')}>
                  <option value="">{t('roadmap.form.chooseMilestone')}</option>
                  {milestones.map((group, index) => (
                    <optgroup key={index} label={group.group}>
                      {group.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </FormField>
            ) : (
              <div className="form-field form-field--wide no-milestones" role="status">
                <p className="form-hint">{t('roadmap.form.noMilestones')}</p>
                <Link to="/roadmap">{t('roadmap.form.openRoadmap')}</Link>
                {errors.milestoneId && <p className="form-error">{errors.milestoneId}</p>}
              </div>
            ))}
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
