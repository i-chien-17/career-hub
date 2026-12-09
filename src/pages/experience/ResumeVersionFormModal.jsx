import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'

/**
 * Add / edit resume version. Render only while open. record: existing or null.
 * onSaved(record) runs after a successful save, before onClose — the
 * Opportunity form uses it to select a version created there (D13).
 */
export default function ResumeVersionFormModal({ record, onClose, onSaved }) {
  const save = useSaveRecord('resumeVersions', 'resume version')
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
      title={editing ? 'Edit Resume Version' : 'Add Resume Version'}
      description="Fields marked * are required. Files are not uploaded; record the file name or a link."
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField label="Version name" required hint="e.g. Data Analyst v3" error={errors.name} className="form-field--wide">
          <input className="input" autoComplete="off" {...bind('name')} />
        </FormField>
        <FormField label="Target role" error={errors.targetRole}>
          <input className="input" {...bind('targetRole')} />
        </FormField>
        <FormField label="Resume last revised" error={errors.updatedDate}>
          <input className="input" type="date" {...bind('updatedDate')} />
        </FormField>
        <FormField label="File name" hint="e.g. resume-data-v3.pdf" error={errors.fileName}>
          <input className="input" {...bind('fileName')} />
        </FormField>
        <FormField label="File link" hint="e.g. a cloud drive link" error={errors.externalUrl}>
          <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('externalUrl')} />
        </FormField>
        <FormField label="Notes" error={errors.notes} className="form-field--wide">
          <textarea className="textarea" rows={3} {...bind('notes')} />
        </FormField>
      </div>
    </RecordFormModal>
  )
}
