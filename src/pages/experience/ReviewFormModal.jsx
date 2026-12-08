import { AlertCircle, AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { INTERVIEW_FORMATS, PUBLISH_STATUSES, REVIEW_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { opportunityLabel } from '../../selectors/opportunities.js'
import { findDiscardedFields } from '../../selectors/reviews.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { joinWithAnd } from '../../utils/format.js'

const MULTILINE = ['questions']

/**
 * Add / edit interview or work review (03 §3.4, 02 §B7). Render only while open.
 * Fields for the other type are hidden; the data layer clears them on save.
 * When that would remove data, a warning lists the fields right after the
 * type is switched, and saving asks for confirmation first.
 * defaults: e.g. { type: 'interview', opportunityId } when started from an opportunity.
 */
export default function ReviewFormModal({ record, defaults, onClose }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('reviews', 'review')
  const form = useRecordForm('reviews', record, { multiline: MULTILINE, defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const isInterview = values.type === 'interview'
  const isWork = values.type === 'work'
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  // Fields of the other type that still hold data (kept in the form until saved).
  const discarded = findDiscardedFields(form.toInput())
  const discardedLabels = joinWithAnd(discarded.map((f) => f.label))
  const typeLabel = isWork ? 'a work review' : 'an interview review'

  const saveAndClose = () => {
    setConfirmingDiscard(false)
    if (save(form, record)) onClose()
  }
  const handleSubmit = () => {
    if (discarded.length) setConfirmingDiscard(true)
    else saveAndClose()
  }

  const opportunities = [...workspace.opportunities].sort((a, b) => opportunityLabel(a).localeCompare(opportunityLabel(b)))
  const opportunityMissing = values.opportunityId && !opportunities.some((o) => o.id === values.opportunityId)

  // Choosing an opportunity fills company/position when they are still empty.
  const handleOpportunityChange = (event) => {
    const id = event.target.value
    setField('opportunityId', id)
    const opportunity = workspace.opportunities.find((o) => o.id === id)
    if (opportunity) {
      if (!values.company.trim()) setField('company', opportunity.company)
      if (!values.position.trim()) setField('position', opportunity.position)
    }
  }

  return (
    <>
    <RecordFormModal
      open
      title={editing ? 'Edit Review' : 'Add Review'}
      description="Fields marked * are required. Keep the original notes here; prepare a shareable copy later."
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">
          Review type
          <span className="form-required" aria-hidden="true">
            *
          </span>
        </legend>
        <div className="segmented" role="radiogroup" aria-label="Review type" aria-required="true" aria-invalid={errors.type ? true : undefined}>
          {REVIEW_TYPES.map((option) => (
            <label key={option.value} className="segmented-option">
              <input type="radio" name="type" value={option.value} checked={values.type === option.value} onChange={(e) => setField('type', e.target.value)} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {errors.type && (
          <p className="form-error">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{errors.type}</span>
          </p>
        )}
        {discarded.length > 0 && (
          <div className="notice notice--warning" role="status">
            <AlertTriangle size={16} aria-hidden="true" />
            <p>
              {discardedLabels} {discarded.length === 1 ? "doesn't" : "don't"} apply to {typeLabel} and will be removed when you
              save. Switch back to keep {discarded.length === 1 ? 'it' : 'them'}.
            </p>
          </div>
        )}
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Basic information</legend>
        <div className="form-grid">
          <FormField label="Company" required error={errors.company}>
            <input className="input" autoComplete="off" {...bind('company')} />
          </FormField>
          <FormField label="Position" error={errors.position}>
            <input className="input" autoComplete="off" {...bind('position')} />
          </FormField>
          <FormField
            label={isWork ? 'Date written' : 'Interview date'}
            required
            hint={isWork ? 'The date you wrote this review.' : undefined}
            error={errors.date}
          >
            <input className="input" type="date" {...bind('date')} />
          </FormField>
        </div>
      </fieldset>

      {isInterview && (
        <fieldset className="form-section">
          <legend className="form-section-title">Interview</legend>
          <div className="form-grid">
            <FormField label="Related opportunity" hint="Optional." error={errors.opportunityId} className="form-field--wide">
              <select className="select" name="opportunityId" value={values.opportunityId} onChange={handleOpportunityChange}>
                <option value="">None</option>
                {opportunityMissing && <option value={values.opportunityId}>(Deleted opportunity)</option>}
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {opportunityLabel(o)}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Stage" hint="e.g. HR screen, Technical, Final" error={errors.stage}>
              <input className="input" {...bind('stage')} />
            </FormField>
            <FormField label="Round" error={errors.round}>
              <input className="input" type="number" min="1" step="1" inputMode="numeric" {...bind('round')} />
            </FormField>
            <FormField label="Format" error={errors.format}>
              <select className="select" {...bind('format')}>
                <option value="">Not set</option>
                {INTERVIEW_FORMATS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Process" error={errors.process} className="form-field--wide">
              <textarea className="textarea" rows={3} {...bind('process')} />
            </FormField>
            <FormField label="Questions" hint="One question per line." error={errors.questions} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('questions')} />
            </FormField>
          </div>
        </fieldset>
      )}

      {isWork && (
        <fieldset className="form-section">
          <legend className="form-section-title">Work</legend>
          <div className="form-grid">
            <FormField label="Work period" hint="e.g. 2025/07 – 2025/08" error={errors.workPeriod}>
              <input className="input" {...bind('workPeriod')} />
            </FormField>
            <FormField label="Work experience" error={errors.roleDescription} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('roleDescription')} />
            </FormField>
          </div>
        </fieldset>
      )}

      <fieldset className="form-section">
        <legend className="form-section-title">Reflection</legend>
        <div className="form-grid">
          <FormField label="Highlights" error={errors.highlights} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('highlights')} />
          </FormField>
          <FormField label="Reflection" error={errors.reflection} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('reflection')} />
          </FormField>
          <FormField label="Advice" error={errors.advice} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('advice')} />
          </FormField>
          <FormField label="Tags" hint="Press Enter or comma to add a tag. Tags are never included in the publishing copy." error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Publishing</legend>
        <PublishFields bind={bind} errors={errors} />
      </fieldset>
    </RecordFormModal>

    <ConfirmDialog
      open={confirmingDiscard}
      title="Remove fields and save?"
      message={`Saving this as ${typeLabel} will permanently remove: ${discardedLabels}.`}
      confirmLabel="Remove and Save"
      cancelLabel="Keep Editing"
      onCancel={() => setConfirmingDiscard(false)}
      onConfirm={saveAndClose}
    />
    </>
  )
}

/** Publish status, platform, URL, published date — also used by Prepare for Publishing. */
export function PublishFields({ bind, errors }) {
  return (
    <div className="form-grid">
      <FormField label="Publish status" error={errors.publishStatus}>
        <select className="select" {...bind('publishStatus')}>
          {PUBLISH_STATUSES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Platform" hint="e.g. a forum or blog" error={errors.publishPlatform}>
        <input className="input" {...bind('publishPlatform')} />
      </FormField>
      <FormField label="Published URL" error={errors.publishUrl}>
        <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('publishUrl')} />
      </FormField>
      <FormField label="Published date" error={errors.publishedDate}>
        <input className="input" type="date" {...bind('publishedDate')} />
      </FormField>
    </div>
  )
}
