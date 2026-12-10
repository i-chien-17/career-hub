import { Plus } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import FormErrorSummary from '../../components/ui/FormErrorSummary.jsx'
import FormField from '../../components/ui/FormField.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { InboxTypeField } from './InboxItemFormModal.jsx'
import { t } from '../../i18n/index.js'

/**
 * Quick capture (V0.2 §3.7): only the content is required.
 * Ctrl/Cmd + Enter in the text box adds the item. After a successful add the
 * parent remounts this form (new `key`), which clears it; `autoFocus` then
 * returns focus to the text box for the next item.
 */
export default function InboxQuickAdd({ onAdded, autoFocus = false }) {
  const save = useSaveRecord('inboxItems')
  const form = useRecordForm('inboxItems', null)
  const { bind, errors } = form

  const submit = (event) => {
    event?.preventDefault()
    if (save(form, null)) onAdded()
  }

  return (
    <form ref={form.formRef} className="card inbox-quick-add" noValidate onSubmit={submit} aria-label={t('inbox.add')}>
      {/* Field errors show beside the fields; the summary only reports a failed save. */}
      <FormErrorSummary message={form.message} />
      <FormField label={t('fields.inboxItems.content')} required hint={t('inbox.quickContentHint')} error={errors.content}>
        <textarea
          className="textarea"
          rows={2}
          autoFocus={autoFocus}
          placeholder={t('inbox.quickPlaceholder')}
          {...bind('content')}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit(event)
          }}
        />
      </FormField>
      <div className="inbox-quick-add-row">
        <InboxTypeField bind={bind} error={errors.type} />
        <FormField label={t('fields.inboxItems.url')} hint={t('forms.optionalHint')} error={errors.url}>
          <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('url')} />
        </FormField>
        <Button type="submit" variant="primary" icon={Plus} className="inbox-quick-add-submit">
          {t('inbox.addButton')}
        </Button>
      </div>
    </form>
  )
}
