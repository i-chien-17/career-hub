import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { EVENT_STATUSES, EVENT_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { opportunityLabel } from '../../selectors/opportunities.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Add / edit calendar event (03 §3.5, 02 §B10). Render only while open.
 * Dates and times are stored exactly as entered — no timezone conversion.
 * defaults: e.g. { startDate } when a calendar day was clicked.
 */
export default function EventFormModal({ record, defaults, onClose }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('calendarEvents')
  const form = useRecordForm('calendarEvents', record, { defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  const opportunities = [...workspace.opportunities].sort((a, b) => opportunityLabel(a).localeCompare(opportunityLabel(b)))
  const opportunityMissing = values.relatedOpportunityId && !opportunities.some((o) => o.id === values.relatedOpportunityId)

  return (
    <RecordFormModal
      open
      title={editing ? t('calendar.editEvent') : t('calendar.addEvent')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t('calendar.form.section')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.title')} required error={errors.title} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('title')} />
          </FormField>
          <FormField label={t('fields.calendarEvents.type')} required error={errors.type}>
            <select className="select" {...bind('type')}>
              <option value="">{t('forms.selectType')}</option>
              {EVENT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t('fields.common.status')} error={errors.status}>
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
        <legend className="form-section-title">{t('forms.sections.dateTime')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.startDate')} required error={errors.startDate}>
            <input className="input" type="date" {...bind('startDate')} />
          </FormField>
          <FormField label={t('fields.common.endDate')} hint={t('forms.oneDayHint')} error={errors.endDate}>
            <input className="input" type="date" {...bind('endDate')} />
          </FormField>
          <div className="form-field form-field--wide">
            <label className="checkbox">
              <input type="checkbox" name="allDay" checked={values.allDay} onChange={(event) => setField('allDay', event.target.checked)} />
              <span>{t('fields.common.allDay')}</span>
            </label>
          </div>
          {!values.allDay && (
            <>
              <FormField label={t('fields.common.startTime')} required error={errors.startTime}>
                <input className="input" type="time" {...bind('startTime')} />
              </FormField>
              <FormField label={t('fields.common.endTime')} hint={t('forms.optionalHint')} error={errors.endTime}>
                <input className="input" type="time" {...bind('endTime')} />
              </FormField>
            </>
          )}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('forms.sections.details')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.location')} hint={t('calendar.form.locationHint')} error={errors.location}>
            <input className="input" {...bind('location')} />
          </FormField>
          <FormField label={t('fields.common.sourceUrl')} error={errors.sourceUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('sourceUrl')} />
          </FormField>
          <FormField label={t('fields.common.relatedOpportunityId')} hint={t('forms.optionalHint')} error={errors.relatedOpportunityId} className="form-field--wide">
            <select className="select" {...bind('relatedOpportunityId')}>
              <option value="">{t('common.none')}</option>
              {opportunityMissing && <option value={values.relatedOpportunityId}>{t('calendar.form.deletedOpportunity')}</option>}
              {opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {opportunityLabel(o)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t('fields.common.description')} error={errors.description} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('description')} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
