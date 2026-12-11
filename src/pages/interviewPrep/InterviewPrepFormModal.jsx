import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import EntityPicker from '../../components/workspace/EntityPicker.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { INTERVIEW_PREP_STATUSES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { PREP_LINKS, defaultPrepTitle, prepSnapshotChanges } from '../../selectors/interviewPrep.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

const RESEARCH_FIELDS = ['companyResearch', 'roleResearch', 'skillGaps']

/**
 * Add / edit an Interview Preparation (V0.4 §4.4). Render only while open.
 * Questions and the checklist are edited on the detail page.
 *
 * Choosing an opportunity fills the empty company and position (the snapshot)
 * and an empty title. Fields that already hold something else are replaced
 * only when the user asks, listing each change (same rule as FR-CM-06).
 */
export default function InterviewPrepFormModal({ record, defaults, note, onClose, onSaved }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('interviewPreparations')
  const form = useRecordForm('interviewPreparations', record, { defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const [picked, setPicked] = useState(false)

  const opportunity = values.opportunityId ? workspace.opportunities.find((o) => o.id === values.opportunityId) : null
  const replace = picked ? prepSnapshotChanges(values, opportunity).replace : {}
  const replaceFields = Object.keys(replace)

  const chooseOpportunity = (id) => {
    setField('opportunityId', id)
    setPicked(Boolean(id))
    const chosen = id ? workspace.opportunities.find((o) => o.id === id) : null
    if (!chosen) return
    const { fill } = prepSnapshotChanges(values, chosen)
    for (const [field, value] of Object.entries(fill)) setField(field, value)
    if (!values.title.trim()) setField('title', defaultPrepTitle(chosen))
  }

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      title={t(editing ? 'interviewPrep.edit' : 'interviewPrep.add')}
      description={note ? `${t('forms.requiredNote')} ${note}` : t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t('interviewPrep.form.section')}</legend>
        <div className="form-grid">
          <div className="entity-link-field form-field--wide">
            <EntityPicker
              collection="opportunities"
              creatable={false}
              label={t('fields.interviewPreparations.opportunityId')}
              hint={t('interviewPrep.form.opportunityHint')}
              value={values.opportunityId}
              error={errors.opportunityId}
              onChange={chooseOpportunity}
            />
            {replaceFields.length > 0 && (
              <div className="entity-suggestion snapshot-diff" role="status">
                <p>{t('interviewPrep.form.snapshotDiffers')}</p>
                <ul>
                  {replaceFields.map((field) => (
                    <li key={field}>
                      {t('coffeeChats.form.snapshotChange', { field: t(`fields.interviewPreparations.${field}`), from: values[field], to: replace[field] })}
                    </li>
                  ))}
                </ul>
                <Button size="sm" onClick={() => Object.entries(replace).forEach(([field, value]) => setField(field, value))}>
                  {t('interviewPrep.form.useOpportunity')}
                </Button>
              </div>
            )}
          </div>
          <FormField label={t('fields.interviewPreparations.title')} required error={errors.title} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('title')} />
          </FormField>
          <FormField label={t('fields.interviewPreparations.company')} hint={t('interviewPrep.form.snapshotHint')} error={errors.company}>
            <input className="input" autoComplete="off" {...bind('company')} />
          </FormField>
          <FormField label={t('fields.interviewPreparations.position')} error={errors.position}>
            <input className="input" autoComplete="off" {...bind('position')} />
          </FormField>
          <FormField label={t('fields.common.status')} error={errors.status}>
            <select className="select" {...bind('status')}>
              {INTERVIEW_PREP_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('interviewPrep.form.researchSection')}</legend>
        <div className="form-grid">
          {RESEARCH_FIELDS.map((field) => (
            <FormField
              key={field}
              label={t(`fields.interviewPreparations.${field}`)}
              hint={t(`interviewPrep.form.hints.${field}`)}
              error={errors[field]}
              className="form-field--wide"
            >
              <textarea className="textarea" rows={4} {...bind(field)} />
            </FormField>
          ))}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('interviewPrep.form.linksSection')}</legend>
        <div className="form-grid">
          {PREP_LINKS.map(([field, collection]) => (
            <div key={field} className="entity-link-field form-field--wide">
              <EntityPicker
                collection={collection}
                multiple
                creatable={false}
                label={t(`fields.interviewPreparations.${field}`)}
                value={values[field]}
                error={errors[field]}
                onChange={(ids) => setField(field, ids)}
              />
            </div>
          ))}
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
