import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { OPPORTUNITY_CATEGORIES, OPPORTUNITY_STATUSES, WORK_MODES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { weightsOf } from '../../selectors/evaluation.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import ResumeVersionFormModal from '../experience/ResumeVersionFormModal.jsx'
import EvaluationFields from './EvaluationFields.jsx'

/**
 * Add / edit opportunity (03 §3.2). Render only while open:
 *   {editing && <OpportunityFormModal record={…} onClose={…} />}
 * record: existing opportunity, or null to create one.
 * startAt: 'evaluation' scrolls to and focuses the Evaluation section on open.
 */
export default function OpportunityFormModal({ record, onClose, startAt }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('opportunities', 'opportunity')
  const form = useRecordForm('opportunities', record)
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
    if (save(form, record)) onClose()
  }

  return (
    <>
      <RecordFormModal
        open
        title={editing ? 'Edit Opportunity' : 'Add Opportunity'}
        description="Fields marked * are required."
        form={form}
        editing={editing}
        onSubmit={handleSubmit}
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
            <FormField label="Category" required error={errors.category}>
              <select className="select" {...bind('category')}>
                <option value="">Select a category</option>
                {OPPORTUNITY_CATEGORIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Status" error={errors.status}>
              <select className="select" {...bind('status')}>
                {OPPORTUNITY_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Job URL" hint="Paste the link to the job post." error={errors.jobUrl} className="form-field--wide">
              <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('jobUrl')} />
            </FormField>
            <FormField label="Deadline" error={errors.deadline}>
              <input className="input" type="date" {...bind('deadline')} />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Job details</legend>
          <div className="form-grid">
            <FormField label="Source" hint="e.g. company site, job board, referral" error={errors.source}>
              <input className="input" {...bind('source')} />
            </FormField>
            <FormField label="Source URL" error={errors.sourceUrl}>
              <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('sourceUrl')} />
            </FormField>
            <FormField label="Location" error={errors.location}>
              <input className="input" {...bind('location')} />
            </FormField>
            <FormField label="Work mode" error={errors.workMode}>
              <select className="select" {...bind('workMode')}>
                {WORK_MODES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Posted date" error={errors.postedDate}>
              <input className="input" type="date" {...bind('postedDate')} />
            </FormField>
            <FormField label="Description" error={errors.description} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('description')} />
            </FormField>
            <FormField label="Requirements" error={errors.requirements} className="form-field--wide">
              <textarea className="textarea" rows={4} {...bind('requirements')} />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Application</legend>
          <div className="form-grid">
            <FormField label="Applied date" error={errors.appliedDate}>
              <input className="input" type="date" {...bind('appliedDate')} />
            </FormField>
            <FormField
              label="Resume version"
              error={errors.resumeVersionId}
              hint={resumes.length ? undefined : 'No resume versions yet. Add one below.'}
            >
              <select className="select" ref={resumeSelectRef} {...bind('resumeVersionId')}>
                <option value="">None</option>
                {resumeMissing && <option value={values.resumeVersionId}>(Deleted version)</option>}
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
                New Resume Version
              </Button>
              <p className="form-inline-link">
                {/* Editing and deleting stay in Resume Library. Leaving the page closes this form; the link says so. */}
                <Link to="/experience?tab=resumes" onClick={onClose}>
                  Manage resume versions
                </Link>{' '}
                <span className="text-muted">(closes this form without saving)</span>
              </p>
            </div>
            <FormField label="Cover letter notes" error={errors.coverLetterNotes} className="form-field--wide">
              <textarea className="textarea" rows={3} {...bind('coverLetterNotes')} />
            </FormField>
            <FormField label="Result" hint="e.g. offer details or rejection feedback" error={errors.result} className="form-field--wide">
              <textarea className="textarea" rows={2} {...bind('result')} />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="form-section" id="opportunity-evaluation">
          <legend className="form-section-title">Evaluation</legend>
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
          <legend className="form-section-title">Notes and tags</legend>
          <div className="form-grid">
            <FormField label="Notes" error={errors.notes} className="form-field--wide">
              <textarea className="textarea" rows={3} {...bind('notes')} />
            </FormField>
            <FormField label="Tags" hint="Press Enter or comma to add a tag." error={errors.tags} className="form-field--wide">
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
