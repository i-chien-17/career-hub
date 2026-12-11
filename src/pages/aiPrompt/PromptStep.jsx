import { ClipboardCopy, ShieldCheck, Users, Wand2 } from 'lucide-react'
import { useRef } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import { buildPromptText, selectionKey } from '../../data/promptBuilder.js'
import { useToast } from '../../state/useToast.js'
import { copyText } from '../../utils/clipboard.js'
import { getLocalToday } from '../../utils/date.js'
import { t } from '../../i18n/index.js'

/**
 * Steps 1–2 of every Prompt Builder dialog (FR-AI-03/04/05, §9.4): tick the
 * data sections (each one can be opened to see exactly what is sent), generate
 * the prompt, edit it, copy it. Nothing is sent or saved.
 * sections: from templateSections(); draft: { selected, prompt, promptFor }.
 */
export default function PromptStep({ template, sections, draft, onChange, idPrefix }) {
  const { showToast } = useToast()
  const promptRef = useRef(null)
  const outdated = draft.prompt !== null && draft.promptFor !== selectionKey(draft.selected)

  const toggle = (key, on) => {
    const selected = on ? [...draft.selected, key] : draft.selected.filter((k) => k !== key)
    onChange({ selected })
  }

  const generate = () => {
    onChange({
      prompt: buildPromptText(template, sections, draft.selected, { today: getLocalToday() }),
      promptFor: selectionKey(draft.selected),
    })
    requestAnimationFrame(() => promptRef.current?.focus())
  }

  const copy = async () => {
    if (await copyText(draft.prompt)) {
      showToast({ message: t('aiPrompt.copied') })
    } else {
      promptRef.current?.focus()
      promptRef.current?.select()
      showToast({ type: 'error', message: t('aiPrompt.copyFailed') })
    }
  }

  return (
    <>
      <p className="privacy-note">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>{t('aiPrompt.privacy')}</span>
      </p>
      {template.thirdParty && (
        <p className="privacy-note">
          <Users size={16} aria-hidden="true" />
          <span>{t('aiPrompt.thirdParty')}</span>
        </p>
      )}

      <fieldset className="form-section">
        <legend className="form-section-title">{t('aiPrompt.steps.data')}</legend>
        <p className="form-hint">{t('aiPrompt.dataHint')}</p>
        <ul className="prompt-sections">
          {sections.map((section) => {
            const checked = section.available && (section.locked || draft.selected.includes(section.key))
            const note = !section.available ? t('aiPrompt.empty') : section.locked ? t('aiPrompt.locked') : null
            return (
              <li key={section.key} className={`prompt-section${section.available ? '' : ' prompt-section--empty'}`}>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    id={`${idPrefix}-section-${section.key}`}
                    checked={checked}
                    disabled={!section.available || section.locked}
                    onChange={(event) => toggle(section.key, event.target.checked)}
                  />
                  <span>
                    {section.label}
                    {note && <span className="text-muted"> ({note})</span>}
                  </span>
                </label>
                {section.available && (
                  <details className="prompt-section-data">
                    <summary aria-label={t('aiPrompt.show', { section: section.label })}>{t('aiPrompt.showShort')}</summary>
                    <pre>{section.text.trim()}</pre>
                  </details>
                )}
              </li>
            )
          })}
        </ul>
        <Button icon={Wand2} onClick={generate}>
          {t('aiPrompt.generate')}
        </Button>
      </fieldset>

      {draft.prompt !== null && (
        <fieldset className="form-section">
          <legend className="form-section-title">{t('aiPrompt.steps.prompt')}</legend>
          {outdated && (
            <p className="form-error ai-import-outdated" role="status">
              {t('aiPrompt.promptOutdated')}
            </p>
          )}
          <FormField label={t('aiPrompt.promptLabel')} hint={t('aiPrompt.promptHint')}>
            <textarea
              ref={promptRef}
              className="textarea ai-import-prompt"
              rows={10}
              value={draft.prompt}
              onChange={(event) => onChange({ prompt: event.target.value })}
            />
          </FormField>
          <Button icon={ClipboardCopy} onClick={copy}>
            {t('aiPrompt.copy')}
          </Button>
        </fieldset>
      )}
    </>
  )
}
