import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { QUESTION_TOPICS } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

/** Add / edit a custom question (kept as written; never translated). */
export default function CustomQuestionFormModal({ record, onClose }) {
  const save = useSaveRecord('coffeeChatQuestions')
  const form = useRecordForm('coffeeChatQuestions', record)
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  return (
    <RecordFormModal
      open
      size="md"
      title={editing ? t('coffeeChats.bank.edit') : t('coffeeChats.bank.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField
          label={t('fields.coffeeChatQuestions.text')}
          required
          hint={t('coffeeChats.bank.textHint')}
          error={errors.text}
          className="form-field--wide"
        >
          <textarea className="textarea" rows={3} {...bind('text')} />
        </FormField>
        <FormField label={t('fields.coffeeChatQuestions.topic')} error={errors.topic}>
          <select className="select" {...bind('topic')}>
            {QUESTION_TOPICS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>
        <div className="form-field form-field--checkbox">
          <label className="checkbox">
            <input type="checkbox" name="favorite" checked={values.favorite} onChange={(event) => setField('favorite', event.target.checked)} />
            <span>{t('fields.coffeeChatQuestions.favorite')}</span>
          </label>
        </div>
      </div>
    </RecordFormModal>
  )
}
