import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { KNOWLEDGE_CATEGORIES, READ_STATUSES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'

const MULTILINE = ['keyTakeaways']
const NOT_FOUND_MESSAGE =
  'This knowledge item was deleted in another tab, so it can no longer be saved. Copy anything you need, then cancel.'

/** Add / edit knowledge item (03 §3.3). Render only while open. record: existing or null. */
export default function KnowledgeFormModal({ record, onClose }) {
  const { createRecord, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const form = useRecordForm('knowledgeItems', record, { multiline: MULTILINE })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  const handleSubmit = () => {
    const input = form.toInput()
    const result = editing ? updateRecord('knowledgeItems', record.id, input) : createRecord('knowledgeItems', input)
    if (result.notFound) {
      form.applyResult({ ok: false, errors: [], message: NOT_FOUND_MESSAGE })
      return
    }
    if (!form.applyResult(result)) return
    showToast({ message: editing ? (result.changed === false ? 'No changes to save.' : 'Knowledge item saved.') : 'Knowledge item added.' })
    onClose()
  }

  return (
    <RecordFormModal
      open
      title={editing ? 'Edit Knowledge' : 'Add Knowledge'}
      description="Fields marked * are required."
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">Basic information</legend>
        <div className="form-grid">
          <FormField label="Title" required error={errors.title} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('title')} />
          </FormField>
          <FormField label="Category" required error={errors.category}>
            <select className="select" {...bind('category')}>
              <option value="">Select a category</option>
              {KNOWLEDGE_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Reading status" error={errors.readStatus}>
            <select className="select" {...bind('readStatus')}>
              {READ_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="URL" error={errors.url} className="form-field--wide">
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('url')} />
          </FormField>
          <FormField label="Source" hint="e.g. publication, website, course" error={errors.source}>
            <input className="input" {...bind('source')} />
          </FormField>
          <FormField label="Author" error={errors.author}>
            <input className="input" {...bind('author')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Related roles and skills</legend>
        <div className="form-grid">
          <FormField label="Related roles" hint="Press Enter or comma to add." error={errors.relatedRoles}>
            <TagInput value={values.relatedRoles} onChange={(list) => setField('relatedRoles', list)} placeholder="e.g. Data Analyst" />
          </FormField>
          <FormField label="Related skills" hint="Press Enter or comma to add." error={errors.relatedSkills}>
            <TagInput value={values.relatedSkills} onChange={(list) => setField('relatedSkills', list)} placeholder="e.g. SQL" />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Notes</legend>
        <div className="form-grid">
          <FormField label="Summary" error={errors.summary} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('summary')} />
          </FormField>
          <FormField label="Key takeaways" hint="One takeaway per line." error={errors.keyTakeaways} className="form-field--wide">
            <textarea className="textarea" rows={4} {...bind('keyTakeaways')} />
          </FormField>
          <FormField label="Personal notes" error={errors.personalNotes} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('personalNotes')} />
          </FormField>
          <FormField label="Tags" hint="Press Enter or comma to add a tag." error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
