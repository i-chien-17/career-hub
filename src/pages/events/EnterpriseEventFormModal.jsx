import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import AiImportNotice from '../../components/workspace/AiImportNotice.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { ENTERPRISE_EVENT_STATUSES, ENTERPRISE_EVENT_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

/**
 * Add / edit enterprise event (V0.2 §3.3). Render only while open.
 * Date and time rules match calendar events; values are stored as entered.
 * importReview: { values, ignored } — opens as the AI import preview (V0.3 §3.2).
 */
export default function EnterpriseEventFormModal({ record, onClose, importReview, onSaved }) {
  const save = useSaveRecord('enterpriseEvents')
  const form = useRecordForm('enterpriseEvents', record, { defaults: importReview?.values })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)

  return (
    <RecordFormModal
      open
      title={importReview ? t('aiImport.review.title', { type: t('aiImport.types.enterpriseEvents') }) : editing ? t('events.edit') : t('events.addFull')}
      submitLabel={importReview ? t('aiImport.review.confirm') : undefined}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={() => {
        const saved = save(form, record)
        if (!saved) return
        onSaved?.(saved)
        onClose()
      }}
      onClose={onClose}
    >
      {importReview && <AiImportNotice collection="enterpriseEvents" review={importReview} />}
      <fieldset className="form-section">
        <legend className="form-section-title">{t('events.form.section')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.title')} required error={errors.title} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('title')} />
          </FormField>
          <FormField label={t('fields.enterpriseEvents.organizer')} error={errors.organizer}>
            <input className="input" autoComplete="off" {...bind('organizer')} />
          </FormField>
          <FormField label={t('fields.enterpriseEvents.type')} required error={errors.type}>
            <select className="select" {...bind('type')}>
              <option value="">{t('forms.selectType')}</option>
              {ENTERPRISE_EVENT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t('fields.common.status')} error={errors.status}>
            <select className="select" {...bind('status')}>
              {ENTERPRISE_EVENT_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label={t('fields.enterpriseEvents.registrationDeadline')}
            hint={t('events.form.registrationHint')} error={errors.registrationDeadline}>
            <input className="input" type="date" {...bind('registrationDeadline')} />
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
          <FormField label={t('fields.common.location')} hint={t('events.form.locationHint')} error={errors.location}>
            <input className="input" {...bind('location')} />
          </FormField>
          <FormField label={t('fields.common.sourceUrl')} hint={t('forms.httpOnlyHint')} error={errors.sourceUrl}>
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('sourceUrl')} />
          </FormField>
          <FormField
            label={t('fields.common.notes')}
            hint={t('events.form.notesHint')} error={errors.notes} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('notes')} />
          </FormField>
          <FormField label={t('fields.common.tags')} hint={t('forms.tagsHint')} error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
