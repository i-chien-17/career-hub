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
import { t } from '../../i18n/index.js'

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
  const save = useSaveRecord('reviews')
  const form = useRecordForm('reviews', record, { multiline: MULTILINE, defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const isInterview = values.type === 'interview'
  const isWork = values.type === 'work'
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  // Fields of the other type that still hold data (kept in the form until saved).
  const discarded = findDiscardedFields(form.toInput())
  const discardedLabels = joinWithAnd(discarded.map((f) => f.label))
  const typeLabel = t(`reviews.typeArticle.${isWork ? 'work' : 'interview'}`)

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
      title={editing ? t('reviews.edit') : t('reviews.add')}
      description={t('reviews.formNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">
          {t('fields.reviews.type')}
          <span className="form-required" aria-hidden="true">
            *
          </span>
        </legend>
        <div className="segmented" role="radiogroup" aria-label={t('fields.reviews.type')} aria-required="true" aria-invalid={errors.type ? true : undefined}>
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
              {t('reviews.discardWarning', { count: discarded.length, fields: discardedLabels, type: typeLabel })}
            </p>
          </div>
        )}
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('forms.sections.basic')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.company')} required error={errors.company}>
            <input className="input" autoComplete="off" {...bind('company')} />
          </FormField>
          <FormField label={t('fields.common.position')} error={errors.position}>
            <input className="input" autoComplete="off" {...bind('position')} />
          </FormField>
          <FormField
            label={isWork ? t('fields.reviews.dateWritten') : t('fields.reviews.interviewDate')}
            required
            hint={isWork ? t('reviews.dateWrittenHint') : undefined}
            error={errors.date}
          >
            <input className="input" type="date" {...bind('date')} />
          </FormField>
        </div>
      </fieldset>

      {isInterview && (
        <fieldset className="form-section">
          <legend className="form-section-title">{t('reviews.interview')}</legend>
          <div className="form-grid">
            <FormField label={t('fields.common.relatedOpportunityId')} hint={t('forms.optionalHint')} error={errors.opportunityId} className="form-field--wide">
              <select className="select" name="opportunityId" value={values.opportunityId} onChange={handleOpportunityChange}>
                <option value="">{t('common.none')}</option>
                {opportunityMissing && <option value={values.opportunityId}>{t('reviews.deletedOpportunity')}</option>}
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {opportunityLabel(o)}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t('fields.reviews.stage')} hint={t('reviews.stageHint')} error={errors.stage}>
              <input className="input" {...bind('stage')} />
            </FormField>
            <FormField label={t('fields.reviews.round')} error={errors.round}>
              <input className="input" type="number" min="1" step="1" inputMode="numeric" {...bind('round')} />
            </FormField>
            <FormField label={t('fields.reviews.format')} error={errors.format}>
              <select className="select" {...bind('format')}>
                <option value="">{t('reviews.notSet')}</option>
                {INTERVIEW_FORMATS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t('fields.reviews.process')} error={errors.process} className="form-field--wide">
              <textarea className="textarea" rows={3} {...bind('process')} />
            </FormField>
            <FormField label={t('fields.reviews.questions')} hint={t('reviews.questionsHint')} error={errors.questions} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('questions')} />
            </FormField>
          </div>
        </fieldset>
      )}

      {isWork && (
        <fieldset className="form-section">
          <legend className="form-section-title">{t('experience.sectionTitles.work')}</legend>
          <div className="form-grid">
            <FormField label={t('fields.reviews.workPeriod')} hint={t('reviews.workPeriodHint')} error={errors.workPeriod}>
              <input className="input" {...bind('workPeriod')} />
            </FormField>
            <FormField label={t('fields.reviews.roleDescription')} error={errors.roleDescription} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('roleDescription')} />
            </FormField>
          </div>
        </fieldset>
      )}

      <fieldset className="form-section">
        <legend className="form-section-title">{t('experience.sectionTitles.reflection')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.reviews.highlights')} error={errors.highlights} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('highlights')} />
          </FormField>
          <FormField label={t('fields.common.reflection')} error={errors.reflection} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('reflection')} />
          </FormField>
          <FormField label={t('fields.reviews.advice')} error={errors.advice} className="form-field--wide">
            <textarea className="textarea" rows={3} {...bind('advice')} />
          </FormField>
          <FormField label={t('fields.common.tags')} hint={t('reviews.tagsHint')} error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('reviews.publishing')}</legend>
        <PublishFields bind={bind} errors={errors} />
      </fieldset>
    </RecordFormModal>

    <ConfirmDialog
      open={confirmingDiscard}
      title={t('reviews.discardTitle')}
      message={t('reviews.discardMessage', { type: typeLabel, fields: discardedLabels })}
      confirmLabel={t('reviews.discardConfirm')}
      cancelLabel={t('reviews.keepEditing')}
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
      <FormField label={t('fields.reviews.publishStatus')} error={errors.publishStatus}>
        <select className="select" {...bind('publishStatus')}>
          {PUBLISH_STATUSES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label={t('fields.reviews.publishPlatform')} hint={t('reviews.platformHint')} error={errors.publishPlatform}>
        <input className="input" {...bind('publishPlatform')} />
      </FormField>
      <FormField label={t('fields.reviews.publishUrl')} error={errors.publishUrl}>
        <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('publishUrl')} />
      </FormField>
      <FormField label={t('fields.reviews.publishedDate')} error={errors.publishedDate}>
        <input className="input" type="date" {...bind('publishedDate')} />
      </FormField>
    </div>
  )
}
