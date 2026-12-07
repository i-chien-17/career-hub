import { buildDeleteMessage } from '../../selectors/references.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'

/**
 * Delete confirmation for any record (02 §A8): states how many records link
 * to it; on confirm, deletes it and clears those links (records are kept).
 *
 * recordNoun: "opportunity", "resume version", …
 * recordLabel: what the user sees, e.g. "Company A · Data Intern"
 */
export default function DeleteRecordDialog({ open, collection, record, recordNoun, recordLabel, onCancel, onDeleted }) {
  const { countReferences, deleteRecord } = useWorkspace()
  const { showToast } = useToast()

  const references = open && record ? countReferences(collection, record.id) : []
  const noun = recordNoun.charAt(0).toUpperCase() + recordNoun.slice(1)

  const handleConfirm = () => {
    const result = deleteRecord(collection, record.id)
    if (result.ok) {
      showToast({ message: `${noun} deleted.` })
      onDeleted?.(result)
    } else if (result.notFound) {
      // Write failures already show a toast from the provider.
      showToast({ type: 'error', message: result.message })
      onCancel()
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title={`Delete ${recordNoun}?`}
      message={
        <div className="confirm-message">
          {recordLabel && <p className="confirm-record">{recordLabel}</p>}
          <p>{buildDeleteMessage(recordNoun, references)}</p>
        </div>
      }
      confirmLabel="Delete"
      onCancel={onCancel}
      onConfirm={handleConfirm}
    />
  )
}
