import { AlertTriangle, ArrowDown, ArrowUp, Check, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { checkDraft, planCounts, planToBatch } from '../../data/aiRoadmapPlan.js'
import { PRIORITIES } from '../../data/schema.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { useToast } from '../../state/useToast.js'
import { compareDateStrings, isValidDateString } from '../../utils/date.js'
import { formatDate } from '../../utils/format.js'
import { t } from '../../i18n/index.js'

const move = (list, index, direction) => {
  const target = direction === 'up' ? index - 1 : index + 1
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

const isLater = (date, limit) => isValidDateString(date) && isValidDateString(limit) && compareDateStrings(date, limit) > 0

/** "Creates 2 milestones and 5 actions." */
const countsText = (key, plan) => {
  const counts = planCounts(plan)
  return t(key, {
    milestones: t('aiPlan.review.milestones', { count: counts.milestones }),
    actions: t('aiPlan.review.actionCount', { count: counts.actions }),
  })
}

/**
 * AI Roadmap Planning preview (§4.6.7 steps 5–8): every field can be edited,
 * items deleted and reordered — on screen only. Confirm checks everything
 * again, then creates all milestones and actions in one write
 * (createRecords). If that fails nothing is kept and the preview stays.
 */
export default function PlanReviewModal({ goal, draft, onChange, ignored, onBack, onDone }) {
  const { workspace, createRecords } = useWorkspace()
  const { showToast } = useToast()
  const idPrefix = useId()
  const [errors, setErrors] = useState({})
  const [general, setGeneral] = useState([])
  const [saveError, setSaveError] = useState(null)

  const fieldId = (key, field) => `${idPrefix}-${key}-${field}`
  const errorFor = (key, field) => errors[`${key}.${field}`]

  const update = (next) => {
    onChange(next)
    setSaveError(null)
  }
  const setMilestone = (mi, patch) => update(draft.map((m, i) => (i === mi ? { ...m, ...patch } : m)))
  const setAction = (mi, ai, patch) =>
    setMilestone(mi, { actions: draft[mi].actions.map((a, i) => (i === ai ? { ...a, ...patch } : a)) })

  const confirm = () => {
    if (!workspace.roadmapGoals.some((g) => g.id === goal.id)) {
      showToast({ type: 'error', message: t('aiPlan.review.goalGone') })
      onDone()
      return
    }
    const checked = checkDraft(draft)
    if (!checked.ok) {
      setErrors(checked.errors)
      setGeneral(checked.general)
      setSaveError(null)
      requestAnimationFrame(() => {
        const first = Object.keys(checked.errors)[0]
        const target = first ? document.getElementById(fieldId(...first.split('.'))) : null
        ;(target ?? document.getElementById(`${idPrefix}-general`))?.focus()
      })
      return
    }
    setErrors({})
    setGeneral([])
    const result = createRecords(planToBatch(goal.id, checked.plan))
    if (!result.ok) {
      const detail = result.message ?? result.errors?.map((e) => e.message).join(' ') ?? ''
      setSaveError(result.message ? t('aiPlan.review.saveFailed', { detail }) : t('aiPlan.review.notSaved', { detail }))
      requestAnimationFrame(() => document.getElementById(`${idPrefix}-save-error`)?.focus())
      return
    }
    showToast({ message: countsText('aiPlan.review.saved', checked.plan) })
    onDone()
  }

  const hasErrors = general.length > 0 || Object.keys(errors).length > 0
  const previewPlan = { milestones: draft.map((m) => ({ actions: m.actions })) }

  return (
    <Modal
      open
      size="lg"
      title={t('aiPlan.review.title', { title: goal.title })}
      description={t('aiPlan.review.intro')}
      onClose={onBack}
      closeOnBackdrop={false}
      footer={
        <>
          <span className="plan-review-summary text-muted" aria-live="polite">
            {countsText('aiPlan.review.summary', previewPlan)}
          </span>
          <Button onClick={onBack}>{t('aiPlan.review.back')}</Button>
          <Button variant="primary" icon={Check} onClick={confirm}>
            {t('aiPlan.review.confirm')}
          </Button>
        </>
      }
    >
      <div className="plan-review">
        <p className="text-muted">{t('aiPlan.review.status')}</p>
        <p className="text-muted">{t('aiPlan.review.backNote')}</p>
        {(ignored.top.length > 0 || ignored.milestone.length > 0 || ignored.action.length > 0) && (
          <p className="ai-import-origin">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{t('aiPlan.review.ignored', { fields: [...new Set([...ignored.top, ...ignored.milestone, ...ignored.action])].join(', ') })}</span>
          </p>
        )}
        {hasErrors && (
          <div id={`${idPrefix}-general`} className="ai-import-problems" role="alert" tabIndex={-1}>
            <p className="ai-import-problems-title">{t('aiPlan.review.fix')}</p>
            {general.length > 0 && (
              <ul>
                {general.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {saveError && (
          <p id={`${idPrefix}-save-error`} className="ai-import-problems" role="alert" tabIndex={-1}>
            {saveError}
          </p>
        )}

        <ol className="plan-milestones">
          {draft.map((milestone, mi) => {
            const n = mi + 1
            const milestoneLate = isLater(milestone.targetDate, goal.targetDate)
            return (
              <li key={milestone.key} className="card plan-milestone">
                <div className="plan-item-head">
                  <h3 className="plan-item-title">{t('aiPlan.review.milestone', { n })}</h3>
                  <div className="move-buttons">
                    <Button size="sm" variant="ghost" icon={ArrowUp} disabled={mi === 0} onClick={() => update(move(draft, mi, 'up'))} aria-label={t('aiPlan.review.moveMilestoneUp', { n })} />
                    <Button size="sm" variant="ghost" icon={ArrowDown} disabled={mi === draft.length - 1} onClick={() => update(move(draft, mi, 'down'))} aria-label={t('aiPlan.review.moveMilestoneDown', { n })} />
                    <Button size="sm" variant="ghost-danger" icon={Trash2} onClick={() => update(draft.filter((_, i) => i !== mi))} aria-label={t('aiPlan.review.deleteMilestone', { n })} />
                  </div>
                </div>
                <div className="form-grid">
                  <FormField label={t('fields.common.title')} required error={errorFor(milestone.key, 'title')} className="form-field--wide">
                    <input id={fieldId(milestone.key, 'title')} className="input" value={milestone.title} onChange={(e) => setMilestone(mi, { title: e.target.value })} />
                  </FormField>
                  <FormField label={t('fields.common.description')} className="form-field--wide">
                    <textarea className="textarea" rows={2} value={milestone.description} onChange={(e) => setMilestone(mi, { description: e.target.value })} />
                  </FormField>
                  <FormField
                    label={t('fields.roadmapMilestones.targetDate')}
                    hint={milestoneLate ? t('aiPlan.review.afterGoal', { date: formatDate(goal.targetDate) }) : undefined}
                    error={errorFor(milestone.key, 'targetDate')}
                  >
                    <input id={fieldId(milestone.key, 'targetDate')} className="input" type="date" value={milestone.targetDate} onChange={(e) => setMilestone(mi, { targetDate: e.target.value })} />
                  </FormField>
                </div>

                <h4 className="plan-actions-title">{t('aiPlan.review.actions')}</h4>
                {errorFor(milestone.key, 'actions') && <p className="form-error">{errorFor(milestone.key, 'actions')}</p>}
                {milestone.actions.length === 0 ? (
                  <p className="text-muted">{t('aiPlan.review.noActions')}</p>
                ) : (
                  <ol className="plan-actions">
                    {milestone.actions.map((action, ai) => {
                      const a = ai + 1
                      const late = isLater(action.dueDate, milestone.targetDate)
                        ? t('aiPlan.review.afterMilestone', { date: formatDate(milestone.targetDate) })
                        : isLater(action.dueDate, goal.targetDate)
                          ? t('aiPlan.review.afterGoal', { date: formatDate(goal.targetDate) })
                          : undefined
                      return (
                        <li key={action.key} className="plan-action">
                          <div className="plan-item-head">
                            <h5 className="plan-item-title">{t('aiPlan.review.action', { n: a })}</h5>
                            <div className="move-buttons">
                              <Button size="sm" variant="ghost" icon={ArrowUp} disabled={ai === 0} onClick={() => setMilestone(mi, { actions: move(milestone.actions, ai, 'up') })} aria-label={t('aiPlan.review.moveActionUp', { n: a, m: n })} />
                              <Button size="sm" variant="ghost" icon={ArrowDown} disabled={ai === milestone.actions.length - 1} onClick={() => setMilestone(mi, { actions: move(milestone.actions, ai, 'down') })} aria-label={t('aiPlan.review.moveActionDown', { n: a, m: n })} />
                              <Button size="sm" variant="ghost-danger" icon={Trash2} onClick={() => setMilestone(mi, { actions: milestone.actions.filter((_, i) => i !== ai) })} aria-label={t('aiPlan.review.deleteAction', { n: a, m: n })} />
                            </div>
                          </div>
                          <div className="form-grid">
                            <FormField label={t('fields.common.title')} required error={errorFor(action.key, 'title')} className="form-field--wide">
                              <input id={fieldId(action.key, 'title')} className="input" value={action.title} onChange={(e) => setAction(mi, ai, { title: e.target.value })} />
                            </FormField>
                            <FormField label={t('fields.common.description')} className="form-field--wide">
                              <textarea className="textarea" rows={2} value={action.description} onChange={(e) => setAction(mi, ai, { description: e.target.value })} />
                            </FormField>
                            <FormField label={t('fields.roadmapActions.dueDate')} hint={late} error={errorFor(action.key, 'dueDate')}>
                              <input id={fieldId(action.key, 'dueDate')} className="input" type="date" value={action.dueDate} onChange={(e) => setAction(mi, ai, { dueDate: e.target.value })} />
                            </FormField>
                            <FormField label={t('fields.roadmapActions.priority')} error={errorFor(action.key, 'priority')}>
                              <select id={fieldId(action.key, 'priority')} className="select" value={action.priority} onChange={(e) => setAction(mi, ai, { priority: e.target.value })}>
                                <option value="">{t('common.none')}</option>
                                {PRIORITIES.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                            </FormField>
                            <FormField label={t('fields.roadmapActions.estimatedHours')} error={errorFor(action.key, 'estimatedHours')}>
                              <input id={fieldId(action.key, 'estimatedHours')} className="input" inputMode="numeric" value={action.estimatedHours} onChange={(e) => setAction(mi, ai, { estimatedHours: e.target.value })} />
                            </FormField>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </Modal>
  )
}
