import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { INBOX_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'

/**
 * Add / edit a Career Inbox item (V0.2 §3.7). The Inbox page adds items with
 * its inline quick-add form; Dashboard Quick Add uses this modal (D17).
 */
export default function InboxItemFormModal({ record, onClose }) {
  const save = useSaveRecord('inboxItems', 'inbox item')
  const form = useRecordForm('inboxItems', record)
  const { bind, errors } = form
  const editing = Boolean(record)

  return (
    <RecordFormModal
      open
      size="md"
      title={editing ? 'Edit Inbox Item' : 'Add to Career Inbox'}
      description="Fields marked * are required."
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField label="Content" required hint={editing ? undefined : 'An idea, question, goal, or resource to explore.'} error={errors.content} className="form-field--wide">
          <textarea className="textarea" rows={4} {...bind('content')} />
        </FormField>
        <InboxTypeField bind={bind} error={errors.type} />
        <FormField label="Link" hint="Optional. http or https only." error={errors.url}>
          <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('url')} />
        </FormField>
      </div>
    </RecordFormModal>
  )
}

export function InboxTypeField({ bind, error }) {
  return (
    <FormField label="Type" error={error}>
      <select className="select" {...bind('type')}>
        {INBOX_TYPES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  )
}
