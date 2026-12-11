import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import AiImportNotice from '../../components/workspace/AiImportNotice.jsx'
import EntityPicker from '../../components/workspace/EntityPicker.jsx'
import { suggestEntityFor } from '../../selectors/taxonomy.js'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { OPPORTUNITY_CATEGORIES, OPPORTUNITY_STATUSES, WORK_MODES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { weightsOf } from '../../selectors/evaluation.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import ResumeVersionFormModal from '../experience/ResumeVersionFormModal.jsx'
import EvaluationFields from './EvaluationFields.jsx'
import { t } from '../../i18n/index.js'

/**
 * Add / edit opportunity (03 §3.2). Render only while open:
 *   {editing && <OpportunityFormModal record={…} onClose={…} />}
 * record: existing opportunity, or null to create one.
 * startAt: 'evaluation' scrolls to and focuses the Evaluation section on open.
 * importReview: { values, ignored } — opens as the AI import preview (V0.3 §3.2),
 *   prefilled and saved only on Confirm & Create. onSaved(record) after a save.
 */
export default function OpportunityFormModal({ record, onClose, startAt, importReview, onSaved }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('opportunities')
  const form = useRecordForm('opportunities', record, { defaults: importReview?.values })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const [addingResume, setAddingResume] = useState(false)
  const resumeSelectRef = useRef(null)

  // Runs after the modal has opened and focused its first field.
  useEffect(() => {
    if (startAt !== 'evaluation') return
    const section = form.formRef.current?.querySelector('#opportunity-evaluation')
    section?.scrollIntoView?.({ block: 'start' })
    // Like Tab into a radio group: the checked option, or the first one.
    const target = section?.querySelector('input:checked') ?? section?.querySelector('input')
    target?.focus({ preventScroll: true })
  }, [startAt, form.formRef])

  const resumes = [...workspace.resumeVersions].sort((a, b) => a.name.localeCompare(b.name))
  // A reference removed in another tab must not stay selected invisibly.
  const resumeMissing = values.resumeVersionId && !resumes.some((r) => r.id === values.resumeVersionId)

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <>
      <RecordFormModal
        open
        title={importReview ? t('aiImport.review.title', { type: t('aiImport.types.opportunities') }) : editing ? t('opportunities.edit') : t('opportunities.add')}
        submitLabel={importReview ? t('aiImport.review.confirm') : undefined}
        description={t('forms.requiredNote')}
        form={form}
        editing={editing}
        onSubmit={handleSubmit}
        onClose={onClose}
      >
        {importReview && <AiImportNotice collection="opportunities" review={importReview} />}
        <fieldset className="form-section">
          <legend className="form-section-title">{t('forms.sections.basic')}</legend>
          <div className="form-grid">
            <FormField label={t('fields.common.company')} required error={errors.company}>
              <input className="input" autoComplete="off" {...bind('company')} />
            </FormField>
            <FormField label={t('fields.common.position')} required error={errors.position}>
              <input className="input" autoComplete="off" {...bind('position')} />
            </FormField>
            <FormField label={t('fields.common.category')} required error={errors.category}>
              <select className="select" {...bind('category')}>
                <option value="">{t('forms.selectCategory')}</option>
                {OPPORTUNITY_CATEGORIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t('fields.common.status')} error={errors.status}>
              <select className="select" {...bind('status')}>
                {OPPORTUNITY_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              label={t('fields.opportunities.jobUrl')}
              hint={t('opportunities.form.jobUrlHint')} error={errors.jobUrl} className="form-field--wide">
              <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('jobUrl')} />
            </FormField>
            <FormField label={t('fields.opportunities.deadline')} error={errors.deadline}>
              <input className="input" type="date" {...bind('deadline')} />
            </FormField>
          </div>
        </fieldset>

        {/* V0.4 D2: optional links next to the company / position text, which stays as written on the posting. */}
        <fieldset className="form-section">
          <legend className="form-section-title">{t('taxonomy.opportunity.section')}</legend>
          <p className="form-hint">{t('taxonomy.opportunity.hint')}</p>
          <div className="form-grid">
            {[
              ['companies', 'companyId', values.company],
              ['roles', 'roleId', values.position],
            ].map(([collection, field, text]) => {
              const suggestion = suggestEntityFor(workspace, collection, text, values[field])
              return (
                <div key={field} className="entity-link-field">
                  <EntityPicker
                    collection={collection}
                    label={t(`fields.opportunities.${field}`)}
                    value={values[field]}
                    error={errors[field]}
                    onChange={(id) => setField(field, id)}
                  />
                  {suggestion && (
                    <p className="entity-suggestion" role="status">
                      <span>{t('taxonomy.opportunity.suggest', { noun: t(`records.noun.${collection}`), name: suggestion.name })}</span>
                      <Button size="sm" onClick={() => setField(field, suggestion.id)}>
                        {t('taxonomy.opportunity.linkIt')}
                      </Button>
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">{t('opportunities.form.jobDetails')}</legend>
          <div className="form-grid">
            <FormField label={t('fields.common.source')} hint={t('opportunities.form.sourceHint')} error={errors.source}>
              <input className="input" {...bind('source')} />
            </FormField>
            <FormField label={t('fields.common.sourceUrl')} error={errors.sourceUrl}>
              <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('sourceUrl')} />
            </FormField>
            <FormField label={t('fields.common.location')} error={errors.location}>
              <input className="input" {...bind('location')} />
            </FormField>
            <FormField label={t('fields.opportunities.workMode')} error={errors.workMode}>
              <select className="select" {...bind('workMode')}>
                {WORK_MODES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t('fields.opportunities.postedDate')} error={errors.postedDate}>
              <input className="input" type="date" {...bind('postedDate')} />
            </FormField>
            <FormField label={t('fields.common.description')} error={errors.description} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('description')} />
            </FormField>
            <FormField label={t('fields.opportunities.requirements')} error={errors.requirements} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('requirements')} />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">{t('opportunities.form.application')}</legend>
          <div className="form-grid">
            <FormField label={t('fields.opportunities.appliedDate')} error={errors.appliedDate}>
              <input className="input" type="date" {...bind('appliedDate')} />
            </FormField>
            <FormField
              label={t('fields.common.resumeVersionId')}
              error={errors.resumeVersionId}
              hint={resumes.length ? undefined : t('opportunities.form.noResumes')}
            >
              <select className="select" ref={resumeSelectRef} {...bind('resumeVersionId')}>
                <option value="">{t('common.none')}</option>
                {resumeMissing && <option value={values.resumeVersionId}>{t('opportunities.form.deletedResume')}</option>}
                {resumes.map((resume) => (
                  <option key={resume.id} value={resume.id}>
                    {resume.name}
                  </option>
                ))}
              </select>
            </FormField>
            <div className="form-field form-field--wide resume-actions">
              {/* D13: create a version without leaving this form; it is selected automatically. */}
              <Button size="sm" icon={Plus} onClick={() => setAddingResume(true)}>
                {t('opportunities.form.newResume')}
              </Button>
              <p className="form-inline-link">
                {/* Editing and deleting stay in Resume Library. Leaving the page closes this form; the link says so. */}
                <Link to="/experience?tab=resumes" onClick={onClose}>
                  {t('opportunities.form.manageResumes')}
                </Link>{' '}
                <span className="text-muted">{t('forms.closesWithoutSaving')}</span>
              </p>
            </div>
            <FormField label={t('fields.opportunities.coverLetterNotes')} error={errors.coverLetterNotes} className="form-field--wide">
              <textarea className="textarea" rows={3} {...bind('coverLetterNotes')} />
            </FormField>
            <FormField
              label={t('fields.opportunities.result')}
              hint={t('opportunities.form.resultHint')} error={errors.result} className="form-field--wide">
              <textarea className="textarea" rows={2} {...bind('result')} />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="form-section" id="opportunity-evaluation">
          <legend className="form-section-title">{t('opportunities.form.evaluation')}</legend>
          <EvaluationFields
            values={values}
            errors={errors}
            bind={bind}
            setField={setField}
            weights={weightsOf(workspace)}
            onLeave={onClose}
          />
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">{t('forms.sections.notesAndTags')}</legend>
          <div className="form-grid">
            <FormField label={t('fields.common.notes')} error={errors.notes} className="form-field--wide">
              <textarea className="textarea" rows={3} {...bind('notes')} />
            </FormField>
            <FormField label={t('fields.common.tags')} hint={t('forms.tagsHint')} error={errors.tags} className="form-field--wide">
              <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
            </FormField>
          </div>
        </fieldset>
      </RecordFormModal>

      {/* A sibling, not a child: its own <dialog> and <form> stack on top of this one. */}
      {addingResume && (
        <ResumeVersionFormModal
          record={null}
          onSaved={(resume) => setField('resumeVersionId', resume.id)}
          onClose={() => {
            setAddingResume(false)
            requestAnimationFrame(() => resumeSelectRef.current?.focus())
          }}
        />
      )}
    </>
  )
}
