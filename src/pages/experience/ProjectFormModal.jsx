import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

/** Add / edit project (03 §3.4). Render only while open. record: existing or null. */
export default function ProjectFormModal({ record, onClose }) {
  const save = useSaveRecord('projects')
  const form = useRecordForm('projects', record)
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  const tagField = (field, label, placeholder) => (
    <FormField label={label} hint={t('forms.addHint')} error={errors[field]}>
      <TagInput value={values[field]} onChange={(list) => setField(field, list)} placeholder={placeholder} />
    </FormField>
  )

  return (
    <RecordFormModal
      open
      title={editing ? t('projects.edit') : t('projects.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t('forms.sections.basic')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.projects.name')} required error={errors.name} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('name')} />
          </FormField>
          <FormField label={t('fields.common.category')} hint={t('projects.categoryHint')} error={errors.category}>
            <input className="input" {...bind('category')} />
          </FormField>
          <FormField label={t('fields.projects.role')} hint={t('projects.roleHint')} error={errors.role}>
            <input className="input" {...bind('role')} />
          </FormField>
          <FormField label={t('fields.common.startDate')} error={errors.startDate}>
            <input className="input" type="date" {...bind('startDate')} />
          </FormField>
          <FormField label={t('fields.common.endDate')} error={errors.endDate}>
            <input className="input" type="date" {...bind('endDate')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('experience.sectionTitles.work')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.projects.objective')} error={errors.objective} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('objective')} />
          </FormField>
          <FormField label={t('fields.projects.contribution')} hint={t('projects.contributionHint')} error={errors.contribution} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('contribution')} />
          </FormField>
          {tagField('methods', t('fields.projects.methods'), t('projects.methodsPlaceholder'))}
          {tagField('tools', t('fields.projects.tools'), t('projects.toolsPlaceholder'))}
          {tagField('skills', t('fields.projects.skills'), t('projects.skillsPlaceholder'))}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('projects.resultsAndLinks')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.projects.results')} error={errors.results} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('results')} />
          </FormField>
          <FormField label={t('fields.common.reflection')} error={errors.reflection} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('reflection')} />
          </FormField>
          <FormField label={t('fields.projects.githubUrl')} error={errors.githubUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('githubUrl')} />
          </FormField>
          <FormField label={t('fields.projects.demoUrl')} error={errors.demoUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('demoUrl')} />
          </FormField>
          <FormField label={t('fields.common.tags')} hint={t('forms.tagsHint')} error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
