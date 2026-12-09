import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { ENTERPRISE_EVENT_STATUSES, ENTERPRISE_EVENT_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'

/**
 * Add / edit enterprise event (V0.2 §3.3). Render only while open.
 * Date and time rules match calendar events; values are stored as entered.
 */
export default function EnterpriseEventFormModal({ record, onClose }) {
  const save = useSaveRecord('enterpriseEvents', 'event')
  const form = useRecordForm('enterpriseEvents', record)
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  return (
    <RecordFormModal
      open
      title={editing ? 'Edit Enterprise Event' : 'Add Enterprise Event'}
      description="Fields marked * are required."
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">Event</legend>
        <div className="form-grid">
          <FormField label="Title" required error={errors.title} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('title')} />
          </FormField>
          <FormField label="Company or organizer" error={errors.organizer}>
            <input className="input" autoComplete="off" {...bind('organizer')} />
          </FormField>
          <FormField label="Event type" required error={errors.type}>
            <select className="select" {...bind('type')}>
              <option value="">Select a type</option>
              {ENTERPRISE_EVENT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Status" error={errors.status}>
            <select className="select" {...bind('status')}>
              {ENTERPRISE_EVENT_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Registration deadline" hint="Shown on the calendar." error={errors.registrationDeadline}>
            <input className="input" type="date" {...bind('registrationDeadline')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Date and time</legend>
        <div className="form-grid">
          <FormField label="Start date" required error={errors.startDate}>
            <input className="input" type="date" {...bind('startDate')} />
          </FormField>
          <FormField label="End date" hint="Leave empty for a one-day event." error={errors.endDate}>
            <input className="input" type="date" {...bind('endDate')} />
          </FormField>
          <div className="form-field form-field--wide">
            <label className="checkbox">
              <input type="checkbox" name="allDay" checked={values.allDay} onChange={(event) => setField('allDay', event.target.checked)} />
              <span>All day</span>
            </label>
          </div>
          {!values.allDay && (
            <>
              <FormField label="Start time" required error={errors.startTime}>
                <input className="input" type="time" {...bind('startTime')} />
              </FormField>
              <FormField label="End time" hint="Optional." error={errors.endTime}>
                <input className="input" type="time" {...bind('endTime')} />
              </FormField>
            </>
          )}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Details</legend>
        <div className="form-grid">
          <FormField label="Location" hint="Address, venue, or online" error={errors.location}>
            <input className="input" {...bind('location')} />
          </FormField>
          <FormField label="Source URL" hint="http or https only." error={errors.sourceUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('sourceUrl')} />
          </FormField>
          <FormField label="Notes" hint="Preparation before the event, or your reflection afterwards." error={errors.notes} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('notes')} />
          </FormField>
          <FormField label="Tags" hint="Press Enter or comma to add a tag." error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
