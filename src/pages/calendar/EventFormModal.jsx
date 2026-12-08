import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { EVENT_STATUSES, EVENT_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { opportunityLabel } from '../../selectors/opportunities.js'
import { useWorkspace } from '../../state/useWorkspace.js'

/**
 * Add / edit calendar event (03 §3.5, 02 §B10). Render only while open.
 * Dates and times are stored exactly as entered — no timezone conversion.
 * defaults: e.g. { startDate } when a calendar day was clicked.
 */
export default function EventFormModal({ record, defaults, onClose }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('calendarEvents', 'event')
  const form = useRecordForm('calendarEvents', record, { defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  const opportunities = [...workspace.opportunities].sort((a, b) => opportunityLabel(a).localeCompare(opportunityLabel(b)))
  const opportunityMissing = values.relatedOpportunityId && !opportunities.some((o) => o.id === values.relatedOpportunityId)

  return (
    <RecordFormModal
      open
      title={editing ? 'Edit Event' : 'Add Event'}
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
          <FormField label="Event type" required error={errors.type}>
            <select className="select" {...bind('type')}>
              <option value="">Select a type</option>
              {EVENT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Status" error={errors.status}>
            <select className="select" {...bind('status')}>
              {EVENT_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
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
          <FormField label="Location" hint="Address or meeting link name" error={errors.location}>
            <input className="input" {...bind('location')} />
          </FormField>
          <FormField label="Source URL" error={errors.sourceUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('sourceUrl')} />
          </FormField>
          <FormField label="Related opportunity" hint="Optional." error={errors.relatedOpportunityId} className="form-field--wide">
            <select className="select" {...bind('relatedOpportunityId')}>
              <option value="">None</option>
              {opportunityMissing && <option value={values.relatedOpportunityId}>(Deleted opportunity)</option>}
              {opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {opportunityLabel(o)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Description" error={errors.description} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('description')} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
