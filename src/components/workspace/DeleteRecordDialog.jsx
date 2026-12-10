import { buildDeleteMessage } from '../../selectors/references.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'
import { t } from '../../i18n/index.js'

/**
 * Delete confirmation for any record (02 §A8): states how many records link
 * to it; on confirm, deletes it and clears those links (records are kept).
 *
 * The record type is named from `collection` (records.noun / records.title).
 * recordLabel: what the user sees, e.g. "Company A · Data Intern"
 */
export default function DeleteRecordDialog({ open, collection, record, recordLabel, onCancel, onDeleted }) {
  const { countReferences, countCascade, deleteRecord } = useWorkspace()
  const { showToast } = useToast()

  const references = open && record ? countReferences(collection, record.id) : []
  // Records deleted along with this one (V0.3 Roadmap cascade), listed in the message.
  const cascade = open && record ? countCascade(collection, record.id) : []
  const noun = t(`records.noun.${collection}`)

  const handleConfirm = () => {
    const result = deleteRecord(collection, record.id)
    if (result.ok) {
      showToast({ message: t('deleteDialog.deleted', { name: t(`records.title.${collection}`) }) })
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
      title={t('deleteDialog.title', { noun })}
      message={
        <div className="confirm-message">
          {recordLabel && <p className="confirm-record">{recordLabel}</p>}
          <p>{buildDeleteMessage(collection, references, cascade)}</p>
        </div>
      }
      confirmLabel={t('common.delete')}
      onCancel={onCancel}
      onConfirm={handleConfirm}
    />
  )
}
