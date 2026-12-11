import { BookPlus, ClipboardCopy, Eye } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { PROMPT_TEMPLATES } from '../../config/promptTemplates.js'
import { defaultSelection, templateSections } from '../../data/promptBuilder.js'
import { collectionFieldLabel } from '../../data/validators.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { useToast } from '../../state/useToast.js'
import { copyText } from '../../utils/clipboard.js'
import { formatDate } from '../../utils/format.js'
import { t } from '../../i18n/index.js'
import KnowledgeFormModal from '../knowledge/KnowledgeFormModal.jsx'
import AppendPreviewModal from './AppendPreviewModal.jsx'
import PromptStep from './PromptStep.jsx'

/** Templates that read a whole collection (Career Inbox Analysis) have no record. */
const NO_RECORD = Object.freeze({})

/** Knowledge Article form values prefilled from a coffee chat summary (the user reviews them). */
function knowledgeDefaults(chat, summary) {
  const name = [chat.company, chat.jobTitle].filter(Boolean).join(' · ')
  return {
    title: name ? t('aiPrompt.knowledge.title', { name }) : t('aiPrompt.knowledge.untitled', { date: formatDate(chat.meetingDate) }),
    category: 'career_insight',
    readStatus: 'completed',
    source: t('aiPrompt.knowledge.source'),
    summary,
    companyIds: chat.companyId ? [chat.companyId] : [],
    roleIds: chat.roleId ? [chat.roleId] : [],
  }
}

/**
 * A text Prompt Builder template (F07) for one record: choose data, copy the
 * prompt, paste the answer, then — depending on the template's result kind —
 * prefill a new Knowledge Article, append to a text field after a full
 * preview, or only view / copy (FR-AI-06/08). Never replaces existing text.
 * recordId: null for templates that read the whole collection. Render only while open.
 */
export default function PromptBuilderFlow({ templateId, collection, recordId, onClose }) {
  const template = PROMPT_TEMPLATES[templateId]
  const { workspace } = useWorkspace()
  const { showToast } = useToast()
  const formId = useId()
  const record = recordId === null ? NO_RECORD : (workspace?.[collection]?.find((r) => r.id === recordId) ?? null)
  const sections = useMemo(() => (record ? templateSections(template, workspace, record, collection) : []), [template, workspace, record, collection])

  const [draft, setDraft] = useState(() => ({ selected: defaultSelection(sections), prompt: null, promptFor: null, result: '' }))
  const [stage, setStage] = useState('builder')
  const appendFields = template.result.kind === 'append' ? template.result.fields(collection) : []
  const [field, setField] = useState(appendFields[0] ?? '')
  const [resultError, setResultError] = useState(null)
  const resultRef = useRef(null)
  const knowledgeSaved = useRef(false)

  // The record was deleted elsewhere (e.g. another tab): nothing to work on.
  useEffect(() => {
    if (!record) onClose()
  }, [record, onClose])
  if (!record) return null

  const change = (patch) => setDraft((current) => ({ ...current, ...patch }))
  const result = draft.result.trim()

  const next = (event) => {
    event.preventDefault()
    if (!result) {
      setResultError(t('aiPrompt.resultRequired'))
      resultRef.current?.focus()
      return
    }
    setStage(template.result.kind === 'createKnowledge' ? 'knowledge' : 'append')
  }

  const copyResult = async () => {
    if (!result) {
      setResultError(t('aiPrompt.resultRequired'))
      resultRef.current?.focus()
      return
    }
    if (await copyText(draft.result)) showToast({ message: t('aiPrompt.resultCopied') })
    else {
      resultRef.current?.focus()
      resultRef.current?.select()
      showToast({ type: 'error', message: t('aiPrompt.copyFailed') })
    }
  }

  if (stage === 'knowledge') {
    return (
      <KnowledgeFormModal
        record={null}
        defaults={knowledgeDefaults(record, result)}
        note={t('aiPrompt.knowledge.note')}
        onSaved={() => {
          knowledgeSaved.current = true
        }}
        onClose={() => (knowledgeSaved.current ? onClose() : setStage('builder'))}
      />
    )
  }

  if (stage === 'append') {
    return (
      <AppendPreviewModal
        collection={collection}
        record={record}
        field={field}
        addition={result}
        onBack={() => setStage('builder')}
        onDone={onClose}
      />
    )
  }

  const kind = template.result.kind
  return (
    <Modal
      open
      size="lg"
      title={t(`prompts.${templateId}.name`)}
      description={t(`prompts.${templateId}.description`)}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        kind === 'view' ? (
          <>
            <Button onClick={onClose}>{t('common.close')}</Button>
            <Button variant="primary" icon={ClipboardCopy} onClick={copyResult}>
              {t('aiPrompt.copyResult')}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>{t('common.cancel')}</Button>
            <Button type="submit" variant="primary" form={formId} icon={kind === 'createKnowledge' ? BookPlus : Eye}>
              {kind === 'createKnowledge' ? t('aiPrompt.createKnowledge') : t('aiPrompt.append.preview')}
            </Button>
          </>
        )
      }
    >
      <form id={formId} noValidate onSubmit={next} className="ai-import">
        <PromptStep template={template} sections={sections} draft={draft} onChange={change} idPrefix={formId} />

        <fieldset className="form-section">
          <legend className="form-section-title">{t('aiPrompt.steps.result')}</legend>
          <FormField label={t('aiPrompt.result')} hint={kind === 'view' ? `${t('aiPrompt.resultHint')} ${t('aiPrompt.viewOnly')}` : t('aiPrompt.resultHint')} error={resultError}>
            <textarea
              ref={resultRef}
              className="textarea"
              rows={8}
              value={draft.result}
              onChange={(event) => {
                change({ result: event.target.value })
                setResultError(null)
              }}
            />
          </FormField>
          {kind === 'append' && (
            <FormField label={t('aiPrompt.append.field')} hint={t('aiPrompt.append.fieldHint')}>
              <select className="select" value={field} onChange={(event) => setField(event.target.value)}>
                {appendFields.map((name) => (
                  <option key={name} value={name}>
                    {collectionFieldLabel(collection, name)}
                  </option>
                ))}
              </select>
            </FormField>
          )}
        </fieldset>
      </form>
    </Modal>
  )
}
