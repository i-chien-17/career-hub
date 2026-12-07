import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'

const NOT_FOUND_MESSAGE =
  'This resume version was deleted in another tab, so it can no longer be saved. Copy anything you need, then cancel.'

/** Add / edit resume version. Render only while open. record: existing or null. */
export default function ResumeVersionFormModal({ record, onClose }) {
  const { createRecord, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const form = useRecordForm('resumeVersions', record)
  const { bind, errors } = form
  const editing = Boolean(record)

  const handleSubmit = () => {
    const input = form.toInput()
    const result = editing ? updateRecord('resumeVersions', record.id, input) : createRecord('resumeVersions', input)
    if (result.notFound) {
      form.applyResult({ ok: false, errors: [], message: NOT_FOUND_MESSAGE })
      return
    }
    if (!form.applyResult(result)) return
    showToast({ message: editing ? (result.changed === false ? 'No changes to save.' : 'Resume version saved.') : 'Resume version added.' })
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
