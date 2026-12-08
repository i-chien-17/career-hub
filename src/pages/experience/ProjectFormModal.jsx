import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'

/** Add / edit project (03 §3.4). Render only while open. record: existing or null. */
export default function ProjectFormModal({ record, onClose }) {
  const save = useSaveRecord('projects', 'project')
  const form = useRecordForm('projects', record)
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  const tagField = (field, label, placeholder) => (
    <FormField label={label} hint="Press Enter or comma to add." error={errors[field]}>
      <TagInput value={values[field]} onChange={(list) => setField(field, list)} placeholder={placeholder} />
    </FormField>
  )

  return (
    <RecordFormModal
      open
      title={editing ? 'Edit Project' : 'Add Project'}
      description="Fields marked * are required."
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">Basic information</legend>
        <div className="form-grid">
          <FormField label="Project name" required error={errors.name} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('name')} />
          </FormField>
          <FormField label="Category" hint="e.g. Course project, Side project, Competition" error={errors.category}>
            <input className="input" {...bind('category')} />
          </FormField>
          <FormField label="Your role" hint="e.g. Data analyst, Team lead" error={errors.role}>
            <input className="input" {...bind('role')} />
          </FormField>
          <FormField label="Start date" error={errors.startDate}>
            <input className="input" type="date" {...bind('startDate')} />
          </FormField>
          <FormField label="End date" error={errors.endDate}>
            <input className="input" type="date" {...bind('endDate')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Work</legend>
        <div className="form-grid">
          <FormField label="Objective" error={errors.objective} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('objective')} />
          </FormField>
          <FormField label="Contribution" hint="What you personally did." error={errors.contribution} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('contribution')} />
          </FormField>
          {tagField('methods', 'Methods', 'e.g. Regression')}
          {tagField('tools', 'Tools', 'e.g. Python')}
          {tagField('skills', 'Skills', 'e.g. Data visualization')}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Results and links</legend>
        <div className="form-grid">
          <FormField label="Results" error={errors.results} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('results')} />
          </FormField>
          <FormField label="Reflection" error={errors.reflection} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('reflection')} />
          </FormField>
          <FormField label="GitHub URL" error={errors.githubUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('githubUrl')} />
          </FormField>
          <FormField label="Demo URL" error={errors.demoUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('demoUrl')} />
          </FormField>
          <FormField label="Tags" hint="Press Enter or comma to add a tag." error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
