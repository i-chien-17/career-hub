import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

/**
 * Add / edit resume version. Render only while open. record: existing or null.
 * onSaved(record) runs after a successful save, before onClose — the
 * Opportunity form uses it to select a version created there (D13).
 */
export default function ResumeVersionFormModal({ record, onClose, onSaved }) {
  const save = useSaveRecord('resumeVersions')
  const form = useRecordForm('resumeVersions', record)
  const { bind, errors } = form
  const editing = Boolean(record)

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      size="md"
      title={editing ? t('resumes.edit') : t('resumes.add')}
      description={t('resumes.formNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField label={t('fields.resumeVersions.name')} required hint={t('resumes.nameHint')} error={errors.name} className="form-field--wide">
          <input className="input" autoComplete="off" {...bind('name')} />
        </FormField>
        <FormField label={t('fields.resumeVersions.targetRole')} error={errors.targetRole}>
          <input className="input" {...bind('targetRole')} />
        </FormField>
        <FormField label={t('fields.resumeVersions.updatedDate')} error={errors.updatedDate}>
          <input className="input" type="date" {...bind('updatedDate')} />
        </FormField>
        <FormField label={t('fields.resumeVersions.fileName')} hint={t('resumes.fileNameHint')} error={errors.fileName}>
          <input className="input" {...bind('fileName')} />
        </FormField>
        <FormField label={t('fields.resumeVersions.externalUrl')} hint={t('resumes.fileLinkHint')} error={errors.externalUrl}>
          <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('externalUrl')} />
        </FormField>
        <FormField label={t('fields.common.notes')} error={errors.notes} className="form-field--wide">
          <textarea className="textarea" rows={3} {...bind('notes')} />
        </FormField>
      </div>
    </RecordFormModal>
  )
}
