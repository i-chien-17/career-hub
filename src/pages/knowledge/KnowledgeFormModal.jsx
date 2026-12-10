import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { KNOWLEDGE_CATEGORIES, READ_STATUSES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

const MULTILINE = ['keyTakeaways']
/** Add / edit knowledge item (03 §3.3). Render only while open. record: existing or null. */
export default function KnowledgeFormModal({ record, onClose }) {
  const save = useSaveRecord('knowledgeItems')
  const form = useRecordForm('knowledgeItems', record, { multiline: MULTILINE })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  const handleSubmit = () => {
    if (save(form, record)) onClose()
  }

  return (
    <RecordFormModal
      open
      title={editing ? t('knowledge.edit') : t('knowledge.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t('forms.sections.basic')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.title')} required error={errors.title} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('title')} />
          </FormField>
          <FormField label={t('fields.common.category')} required error={errors.category}>
            <select className="select" {...bind('category')}>
              <option value="">{t('forms.selectCategory')}</option>
              {KNOWLEDGE_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t('fields.common.readStatus')} error={errors.readStatus}>
            <select className="select" {...bind('readStatus')}>
              {READ_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t('fields.common.url')} error={errors.url} className="form-field--wide">
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('url')} />
          </FormField>
          <FormField label={t('fields.common.source')} hint={t('knowledge.form.sourceHint')} error={errors.source}>
            <input className="input" {...bind('source')} />
          </FormField>
          <FormField label={t('fields.knowledgeItems.author')} error={errors.author}>
            <input className="input" {...bind('author')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('knowledge.form.related')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.knowledgeItems.relatedRoles')} hint={t('forms.addHint')} error={errors.relatedRoles}>
            <TagInput value={values.relatedRoles} onChange={(list) => setField('relatedRoles', list)} placeholder={t('knowledge.form.rolePlaceholder')} />
          </FormField>
          <FormField label={t('fields.knowledgeItems.relatedSkills')} hint={t('forms.addHint')} error={errors.relatedSkills}>
            <TagInput value={values.relatedSkills} onChange={(list) => setField('relatedSkills', list)} placeholder={t('knowledge.form.skillPlaceholder')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('knowledge.detail.notes')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.knowledgeItems.summary')} error={errors.summary} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('summary')} />
          </FormField>
          <FormField
            label={t('fields.knowledgeItems.keyTakeaways')}
            hint={t('knowledge.form.takeawaysHint')} error={errors.keyTakeaways} className="form-field--wide">
            <textarea className="textarea" rows={4} {...bind('keyTakeaways')} />
          </FormField>
          <FormField label={t('fields.knowledgeItems.personalNotes')} error={errors.personalNotes} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('personalNotes')} />
          </FormField>
          <FormField label={t('fields.common.tags')} hint={t('forms.tagsHint')} error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
