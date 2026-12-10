import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

const MULTILINE = ['responsibilities']

/** Add / edit internship (03 §3.4). Render only while open. record: existing or null. */
export default function InternshipFormModal({ record, onClose }) {
  const save = useSaveRecord('internships')
  const form = useRecordForm('internships', record, { multiline: MULTILINE })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  return (
    <RecordFormModal
      open
      title={editing ? t('internships.edit') : t('internships.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t('forms.sections.basic')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.company')} required error={errors.company}>
            <input className="input" autoComplete="off" {...bind('company')} />
          </FormField>
          <FormField label={t('fields.common.position')} required error={errors.position}>
            <input className="input" autoComplete="off" {...bind('position')} />
          </FormField>
          <FormField label={t('fields.common.startDate')} error={errors.startDate}>
            <input className="input" type="date" {...bind('startDate')} />
          </FormField>
          <FormField label={t('fields.common.endDate')} hint={t('internships.endDateHint')} error={errors.endDate}>
            <input className="input" type="date" {...bind('endDate')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('experience.sectionTitles.work')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.description')} error={errors.description} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('description')} />
          </FormField>
          <FormField label={t('fields.internships.responsibilities')} hint={t('internships.responsibilitiesHint')} error={errors.responsibilities} className="form-field--wide">
            <textarea className="textarea" rows={4} {...bind('responsibilities')} />
          </FormField>
          <FormField label={t('fields.internships.tools')} hint={t('forms.addHint')} error={errors.tools}>
            <TagInput value={values.tools} onChange={(list) => setField('tools', list)} placeholder={t('internships.toolsPlaceholder')} />
          </FormField>
          <FormField label={t('fields.internships.skills')} hint={t('forms.addHint')} error={errors.skills}>
            <TagInput value={values.skills} onChange={(list) => setField('skills', list)} placeholder={t('internships.skillsPlaceholder')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('experience.sectionTitles.reflection')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.internships.problems')} hint={t('internships.problemsHint')} error={errors.problems}>
            <textarea className="textarea" rows={3} {...bind('problems')} />
          </FormField>
          <FormField label={t('fields.internships.solutions')} hint={t('internships.solutionsHint')} error={errors.solutions}>
            <textarea className="textarea" rows={3} {...bind('solutions')} />
          </FormField>
          <FormField label={t('fields.internships.outcomes')} error={errors.outcomes} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('outcomes')} />
          </FormField>
          <FormField label={t('fields.common.reflection')} error={errors.reflection} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('reflection')} />
          </FormField>
          <FormField label={t('fields.common.tags')} hint={t('forms.tagsHint')} error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
