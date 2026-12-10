import { ClipboardCopy, Inbox, ShieldCheck, Wand2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { IMPORT_TYPE_KEYS, buildPrompt, parseAiImport, promptSourceKey } from '../../data/aiImport.js'
import { useToast } from '../../state/useToast.js'
import { copyText } from '../../utils/clipboard.js'
import { isSafeHttpUrl } from '../../utils/url.js'
import { t } from '../../i18n/index.js'

/**
 * Step 1 of AI-assisted Import: choose a type, give the source, copy the
 * prompt, paste the JSON. Invalid JSON is rejected with a reason per field;
 * valid JSON goes to the preview form (onPreview). Nothing is saved here.
 * draft / onChange: state kept by AiImportFlow so Back keeps it.
 * fromInbox: started from a Career Inbox item (P7): says the item is kept.
 */
export default function AiImportModal({ draft, onChange, onPreview, onClose, fromInbox = false }) {
  const { showToast } = useToast()
  const formId = useId()
  const typeName = useId()
  const promptRef = useRef(null)
  const jsonRef = useRef(null)
  const [sourceError, setSourceError] = useState({})
  const [problems, setProblems] = useState(null)

  const outdated = draft.prompt && draft.promptFor !== promptSourceKey(draft)

  const generate = () => {
    const errors = {}
    if (!draft.url.trim() && !draft.text.trim()) errors.text = t('aiImport.sourceRequired')
    else if (draft.url.trim() && !isSafeHttpUrl(draft.url.trim())) errors.url = t('validation.invalidUrl', { label: t('aiImport.sourceUrl') })
    setSourceError(errors)
    if (Object.keys(errors).length) return
    onChange({ prompt: buildPrompt(draft.type, { url: draft.url, text: draft.text }), promptFor: promptSourceKey(draft) })
    requestAnimationFrame(() => promptRef.current?.focus())
  }

  const copy = async () => {
    if (await copyText(draft.prompt)) {
      showToast({ message: t('aiImport.copied') })
    } else {
      promptRef.current?.focus()
      promptRef.current?.select()
      showToast({ type: 'error', message: t('aiImport.copyFailed') })
    }
  }

  const preview = (event) => {
    event.preventDefault()
    const url = draft.url.trim()
    const result = parseAiImport(draft.type, draft.json, { sourceUrl: url })
    if (!result.ok) {
      setProblems(result.errors)
      requestAnimationFrame(() => document.getElementById(`${formId}-problems`)?.focus())
      return
    }
    setProblems(null)
    onPreview({ collection: draft.type, values: result.values, ignored: result.ignored })
  }

  return (
    <Modal
      open
      size="lg"
      title={t('aiImport.title')}
      description={t('aiImport.description')}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" form={formId}>
            {t('aiImport.preview')}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={preview} className="ai-import">
        <p className="privacy-note">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{t('aiImport.privacy')}</span>
        </p>
        {fromInbox && (
          <p className="ai-import-origin">
            <Inbox size={16} aria-hidden="true" />
            <span>{t('aiImport.fromInbox')}</span>
          </p>
        )}

        <fieldset className="form-section">
          <legend className="form-section-title">{t('aiImport.steps.type')}</legend>
          <div className="ai-import-types">
            {IMPORT_TYPE_KEYS.map((type) => (
              <label key={type} className={`choice-card${draft.type === type ? ' choice-card--selected' : ''}`}>
                <input
                  type="radio"
                  name={typeName}
                  value={type}
                  checked={draft.type === type}
                  onChange={() => {
                    onChange({ type })
                    setProblems(null)
                  }}
                />
                <span>{t(`aiImport.types.${type}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">{t('aiImport.steps.source')}</legend>
          <div className="form-grid">
            <FormField label={t('aiImport.sourceUrl')} hint={t('aiImport.sourceUrlHint')} error={sourceError.url} className="form-field--wide">
              <input
                className="input"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={draft.url}
                onChange={(event) => {
                  onChange({ url: event.target.value })
                  setSourceError({})
                }}
              />
            </FormField>
            <FormField label={t('aiImport.sourceText')} hint={t('aiImport.sourceTextHint')} error={sourceError.text} className="form-field--wide">
              <textarea
                className="textarea"
                rows={4}
                value={draft.text}
                onChange={(event) => {
                  onChange({ text: event.target.value })
                  setSourceError({})
                }}
              />
            </FormField>
          </div>
          <Button icon={Wand2} onClick={generate}>
            {t('aiImport.generate')}
          </Button>
        </fieldset>

        {draft.prompt && (
          <fieldset className="form-section">
            <legend className="form-section-title">{t('aiImport.steps.prompt')}</legend>
            {outdated && (
              <p className="form-error ai-import-outdated" role="status">
                {t('aiImport.promptOutdated')}
              </p>
            )}
            <FormField label={t('aiImport.promptLabel')} hint={t('aiImport.promptHint')}>
              <textarea ref={promptRef} className="textarea ai-import-prompt" rows={8} readOnly value={draft.prompt} />
            </FormField>
            <Button icon={ClipboardCopy} onClick={copy}>
              {t('aiImport.copy')}
            </Button>
          </fieldset>
        )}

        <fieldset className="form-section">
          <legend className="form-section-title">{t('aiImport.steps.paste')}</legend>
          <FormField label={t('aiImport.json')} hint={t('aiImport.jsonHint')}>
            <textarea
              ref={jsonRef}
              className="textarea ai-import-json"
              rows={8}
              spellCheck={false}
              value={draft.json}
              onChange={(event) => {
                onChange({ json: event.target.value })
                setProblems(null)
              }}
            />
          </FormField>
          {problems && (
            <div id={`${formId}-problems`} className="ai-import-problems" role="alert" tabIndex={-1}>
              <p className="ai-import-problems-title">{t('aiImport.errorsTitle')}</p>
              <p>{t('aiImport.errorsText')}</p>
              <ul>
                {problems.map((problem, index) => (
                  <li key={`${problem.field}-${problem.code}-${index}`}>
                    {problem.field && <code>{problem.field}</code>} {problem.message}
                    {problem.allowed && <span className="ai-import-allowed">{t('aiImport.allowed', { values: problem.allowed.join(', ') })}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </fieldset>
      </form>
    </Modal>
  )
}
