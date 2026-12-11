import { ListChecks } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { PROMPT_TEMPLATES } from '../../config/promptTemplates.js'
import { parseRoadmapPlan, planToDraft } from '../../data/aiRoadmapPlan.js'
import { defaultSelection, templateSections } from '../../data/promptBuilder.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'
import PlanReviewModal from './PlanReviewModal.jsx'
import PromptStep from './PromptStep.jsx'

const template = PROMPT_TEMPLATES.roadmapPlanning

/**
 * AI Roadmap Planning (§4.6.7) for one goal: prompt → paste JSON → whole-plan
 * check (any problem rejects it, nothing is shown or saved) → editable
 * preview → one atomic write. Cancel or close at any step saves nothing.
 * Render only while open.
 */
export default function RoadmapPlanFlow({ goalId, onClose }) {
  const { workspace } = useWorkspace()
  const formId = useId()
  const goal = workspace?.roadmapGoals.find((g) => g.id === goalId) ?? null
  const sections = useMemo(() => (goal ? templateSections(template, workspace, goal, 'roadmapGoals') : []), [workspace, goal])

  const [draft, setDraft] = useState(() => ({ selected: defaultSelection(sections), prompt: null, promptFor: null }))
  const [json, setJson] = useState('')
  const [problems, setProblems] = useState(null)
  const [review, setReview] = useState(null) // { draft, ignored }

  useEffect(() => {
    if (!goal) onClose()
  }, [goal, onClose])
  if (!goal) return null

  const check = (event) => {
    event.preventDefault()
    const result = parseRoadmapPlan(json)
    if (!result.ok) {
      setProblems(result.errors)
      requestAnimationFrame(() => document.getElementById(`${formId}-problems`)?.focus())
      return
    }
    setProblems(null)
    setReview({ draft: planToDraft(result.plan), ignored: result.ignored })
  }

  if (review) {
    return (
      <PlanReviewModal
        goal={goal}
        draft={review.draft}
        ignored={review.ignored}
        onChange={(next) => setReview((current) => ({ ...current, draft: next }))}
        onBack={() => setReview(null)}
        onDone={onClose}
      />
    )
  }

  return (
    <Modal
      open
      size="lg"
      title={t('aiPlan.title')}
      description={t('aiPlan.description', { title: goal.title })}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" form={formId} icon={ListChecks}>
            {t('aiPlan.check')}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={check} className="ai-import">
        <PromptStep template={template} sections={sections} draft={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} idPrefix={formId} />

        <fieldset className="form-section">
          <legend className="form-section-title">{t('aiPlan.pasteStep')}</legend>
          <FormField label={t('aiPlan.json')} hint={t('aiPlan.jsonHint')}>
            <textarea
              className="textarea ai-import-json"
              rows={8}
              spellCheck={false}
              value={json}
              onChange={(event) => {
                setJson(event.target.value)
                setProblems(null)
              }}
            />
          </FormField>
          {problems && (
            <div id={`${formId}-problems`} className="ai-import-problems" role="alert" tabIndex={-1}>
              <p className="ai-import-problems-title">{t('aiPlan.errorsTitle')}</p>
              <p>{t('aiPlan.errorsText')}</p>
              <ul>
                {problems.map((problem, index) => (
                  <li key={`${problem.code}-${index}`}>{problem.message}</li>
                ))}
              </ul>
            </div>
          )}
        </fieldset>
      </form>
    </Modal>
  )
}
