import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'

const MULTILINE = ['responsibilities']

/** Add / edit internship (03 §3.4). Render only while open. record: existing or null. */
export default function InternshipFormModal({ record, onClose }) {
  const save = useSaveRecord('internships', 'internship')
  const form = useRecordForm('internships', record, { multiline: MULTILINE })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  return (
    <RecordFormModal
      open
      title={editing ? 'Edit Internship' : 'Add Internship'}
      description="Fields marked * are required."
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">Basic information</legend>
        <div className="form-grid">
          <FormField label="Company" required error={errors.company}>
            <input className="input" autoComplete="off" {...bind('company')} />
          </FormField>
          <FormField label="Position" required error={errors.position}>
            <input className="input" autoComplete="off" {...bind('position')} />
          </FormField>
          <FormField label="Start date" error={errors.startDate}>
            <input className="input" type="date" {...bind('startDate')} />
          </FormField>
          <FormField label="End date" hint="Leave empty if the internship is ongoing." error={errors.endDate}>
            <input className="input" type="date" {...bind('endDate')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Work</legend>
        <div className="form-grid">
          <FormField label="Description" error={errors.description} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('description')} />
          </FormField>
          <FormField label="Responsibilities" hint="One responsibility per line." error={errors.responsibilities} className="form-field--wide">
            <textarea className="textarea" rows={4} {...bind('responsibilities')} />
          </FormField>
          <FormField label="Tools" hint="Press Enter or comma to add." error={errors.tools}>
            <TagInput value={values.tools} onChange={(list) => setField('tools', list)} placeholder="e.g. Excel" />
          </FormField>
          <FormField label="Skills" hint="Press Enter or comma to add." error={errors.skills}>
            <TagInput value={values.skills} onChange={(list) => setField('skills', list)} placeholder="e.g. Data cleaning" />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Reflection</legend>
        <div className="form-grid">
          <FormField label="Problems" hint="Challenges you faced." error={errors.problems}>
            <textarea className="textarea" rows={3} {...bind('problems')} />
          </FormField>
          <FormField label="Solutions" hint="How you handled them." error={errors.solutions}>
            <textarea className="textarea" rows={3} {...bind('solutions')} />
          </FormField>
          <FormField label="Outcomes" error={errors.outcomes} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('outcomes')} />
          </FormField>
          <FormField label="Reflection" error={errors.reflection} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('reflection')} />
          </FormField>
          <FormField label="Tags" hint="Press Enter or comma to add a tag." error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
