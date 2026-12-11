import { ArrowDown, ArrowLeft, ArrowUp, FileSearch, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import ChecklistEditor from '../../components/workspace/ChecklistEditor.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { INTERVIEW_PREP_STATUSES, STATUS_TONES, getLabel } from '../../data/schema.js'
import { experienceHref } from '../../selectors/knowledgeLinks.js'
import { interviewReviewsForPrep, PREP_LINKS, PREP_LIST_HREF, prepProgress, prepQuestions, prepSubtitle } from '../../selectors/interviewPrep.js'
import { appendItem, moveItem, removeItem, updateItem } from '../../selectors/orderedItems.js'
import { describeInterviewStage } from '../../selectors/reviews.js'
import { recordName, recordsByIds } from '../../selectors/taxonomy.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate, formatTimestamp } from '../../utils/format.js'
import ReviewFormModal from '../experience/ReviewFormModal.jsx'
import InterviewPrepFormModal from './InterviewPrepFormModal.jsx'
import PrepQuestionModal from './PrepQuestionModal.jsx'
import { t } from '../../i18n/index.js'

const LINK_HREFS = {
  knowledgeItems: (id) => `/knowledge/${id}`,
  internships: (id) => experienceHref('internships', id),
  projects: (id) => experienceHref('projects', id),
  coffeeChats: (id) => `/coffee-chats/${id}`,
}

/** One interview preparation (V0.4 FR-IP-03 … FR-IP-09, FR-IP-11). */
export default function InterviewPrepDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const [dialog, setDialog] = useState(null) // 'edit' | 'delete' | 'review'

  const prep = workspace.interviewPreparations.find((p) => p.id === id)

  if (!prep) {
    return (
      <>
        <PageHeader title={t('pageTitles.interviewPrepDetails')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('interviewPrep.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to={PREP_LIST_HREF}>
                {t('interviewPrep.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const opportunity = prep.opportunityId ? workspace.opportunities.find((o) => o.id === prep.opportunityId) : null
  const close = () => setDialog(null)

  /** Saves one field; shows the error and returns false when it fails. */
  const saveField = (changes, message) => {
    const result = updateRecord('interviewPreparations', prep.id, changes)
    if (result.ok) {
      if (message) showToast({ message })
      return true
    }
    if (result.notFound) showToast({ type: 'error', message: t('interviewPrep.gone') })
    else if (result.errors?.length) showToast({ type: 'error', message: result.errors[0].message })
    return false
  }

  return (
    <>
      <Link className="back-link" to={PREP_LIST_HREF}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('interviewPrep.title')}
      </Link>

      <PageHeader
        title={prep.title}
        description={prepSubtitle(workspace, prep)}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setDialog('edit')}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDialog('delete')}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="detail-summary">
        <StatusBadge label={getLabel(INTERVIEW_PREP_STATUSES, prep.status)} tone={STATUS_TONES.interviewPrep[prep.status]} />
        <span>{t('interviewPrep.progressSummary', prepProgress(prep))}</span>
        {opportunity ? (
          <Link to={`/opportunities/${opportunity.id}`}>{t('interviewPrep.detail.opportunityLink', { name: recordName(opportunity, 'opportunities') })}</Link>
        ) : (
          <span className="text-muted">{t('interviewPrep.detail.noOpportunity')}</span>
        )}
      </div>

      <div className="detail-layout detail-layout--stack">
        <section className="card detail-section" aria-labelledby="prep-research">
          <div className="section-heading-row">
            <h2 id="prep-research" className="section-title">
              {t('interviewPrep.form.researchSection')}
            </h2>
            <Button size="sm" icon={Pencil} onClick={() => setDialog('edit')}>
              {t('common.edit')}
            </Button>
          </div>
          {prep.companyResearch || prep.roleResearch || prep.skillGaps ? (
            <DetailList
              items={['companyResearch', 'roleResearch', 'skillGaps'].map((field) => ({
                label: t(`fields.interviewPreparations.${field}`),
                value: prep[field],
                wide: true,
              }))}
            />
          ) : (
            <p className="text-muted">{t('interviewPrep.detail.researchEmpty')}</p>
          )}
        </section>

        <QuestionsSection prep={prep} onSave={saveField} />

        <ChecklistSection prep={prep} onSave={saveField} />

        <section className="card detail-section" aria-labelledby="prep-links">
          <div className="section-heading-row">
            <h2 id="prep-links" className="section-title">
              {t('interviewPrep.detail.links')}
            </h2>
            <Button size="sm" icon={Pencil} onClick={() => setDialog('edit')}>
              {t('common.edit')}
            </Button>
          </div>
          <PrepLinks workspace={workspace} prep={prep} />
        </section>

        <section className="card detail-section" aria-labelledby="prep-reviews">
          <PrepReviews workspace={workspace} prep={prep} onAdd={opportunity ? () => setDialog('review') : null} />
        </section>
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(prep.createdAt), updated: formatTimestamp(prep.updatedAt) })}
      </p>

      {dialog === 'edit' && <InterviewPrepFormModal record={prep} onClose={close} />}

      {dialog === 'review' && opportunity && (
        <ReviewFormModal
          record={null}
          defaults={{ type: 'interview', opportunityId: opportunity.id, company: prep.company || opportunity.company, position: prep.position || opportunity.position }}
          onClose={close}
        />
      )}

      <DeleteRecordDialog
        open={dialog === 'delete'}
        collection="interviewPreparations"
        record={prep}
        recordLabel={prep.title}
        onCancel={close}
        onDeleted={() => navigate(PREP_LIST_HREF, { replace: true })}
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Questions with answer drafts (FR-IP-04, FR-IP-05)                   */
/* ------------------------------------------------------------------ */

function QuestionsSection({ prep, onSave }) {
  const [editing, setEditing] = useState(undefined) // undefined: closed, null: new, question: edit
  const [removing, setRemoving] = useState(null)
  const questions = prepQuestions(prep)
  const { answered } = prepProgress(prep)

  const save = (questionsList, message) => onSave({ questions: questionsList }, message)

  const move = (item, direction) => {
    const next = moveItem(questions, item.id, direction)
    if (!next || !save(next)) return
    requestAnimationFrame(() => {
      const same = document.getElementById(`pq-${direction}-${item.id}`)
      const other = document.getElementById(`pq-${direction === 'up' ? 'down' : 'up'}-${item.id}`)
      ;(same && !same.disabled ? same : other)?.focus()
    })
  }

  const submit = (fields) =>
    editing
      ? save(updateItem(questions, editing.id, fields), t('interviewPrep.questions.updated'))
      : save(appendItem(questions, fields), t('interviewPrep.questions.added'))

  const confirmRemove = () => {
    if (save(removeItem(questions, removing.id), t('interviewPrep.questions.removed'))) {
      setRemoving(null)
      requestAnimationFrame(() => document.getElementById('prep-questions')?.focus())
    }
  }

  return (
    <section className="card detail-section" aria-labelledby="prep-questions">
      <div className="section-heading-row">
        <h2 id="prep-questions" className="section-title" tabIndex={-1}>
          {t('fields.interviewPreparations.questions')}
          {questions.length > 0 && (
            <span className="section-title-meta">{t('interviewPrep.questions.progress', { answered, total: questions.length })}</span>
          )}
        </h2>
        <Button size="sm" icon={Plus} onClick={() => setEditing(null)}>
          {t('interviewPrep.questions.add')}
        </Button>
      </div>

      {questions.length === 0 ? (
        <p className="text-muted">{t('interviewPrep.questions.empty')}</p>
      ) : (
        <ol className="prep-question-list">
          {questions.map((item, index) => (
            <li key={item.id} className="prep-question">
              <div className="move-buttons">
                <Button
                  id={`pq-up-${item.id}`}
                  size="sm"
                  variant="ghost"
                  icon={ArrowUp}
                  disabled={index === 0}
                  onClick={() => move(item, 'up')}
                  aria-label={t('interviewPrep.questions.moveUp', { text: item.question })}
                />
                <Button
                  id={`pq-down-${item.id}`}
                  size="sm"
                  variant="ghost"
                  icon={ArrowDown}
                  disabled={index === questions.length - 1}
                  onClick={() => move(item, 'down')}
                  aria-label={t('interviewPrep.questions.moveDown', { text: item.question })}
                />
              </div>
              <div className="prep-question-body">
                <h3 className="prep-question-text">{item.question}</h3>
                {item.answerDraft?.trim() ? (
                  <p className="detail-text prep-answer">{item.answerDraft}</p>
                ) : (
                  <p className="text-muted prep-answer">{t('interviewPrep.questions.noAnswer')}</p>
                )}
              </div>
              <div className="checklist-actions">
                <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(item)} aria-label={t('interviewPrep.questions.editAria', { text: item.question })} />
                <Button
                  size="sm"
                  variant="ghost-danger"
                  icon={Trash2}
                  onClick={() => setRemoving(item)}
                  aria-label={t('interviewPrep.questions.removeAria', { text: item.question })}
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      {editing !== undefined && <PrepQuestionModal question={editing} onSubmit={submit} onClose={() => setEditing(undefined)} />}

      <ConfirmDialog
        open={Boolean(removing)}
        title={t('interviewPrep.questions.removeTitle')}
        message={removing ? t('interviewPrep.questions.removeMessage', { text: removing.question }) : ''}
        confirmLabel={t('common.delete')}
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Checklist (FR-IP-07)                                                */
/* ------------------------------------------------------------------ */

function ChecklistSection({ prep, onSave }) {
  const { done, total } = prepProgress(prep)
  return (
    <section className="card detail-section" aria-labelledby="prep-checklist">
      <h2 id="prep-checklist" className="section-title" tabIndex={-1}>
        {t('fields.interviewPreparations.checklist')}
        {total > 0 && <span className="section-title-meta">{t('coffeeChats.followUps.progress', { done, total })}</span>}
      </h2>
      <ChecklistEditor
        items={prep.checklist}
        onSave={(checklist, message) => onSave({ checklist }, message)}
        labels="interviewPrep.checklist"
        idPrefix="pc"
        focusId="prep-checklist"
      />
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Links (FR-IP-08) and interview reviews (FR-IP-09)                   */
/* ------------------------------------------------------------------ */

function PrepLinks({ workspace, prep }) {
  const groups = PREP_LINKS.map(([field, collection]) => ({ field, collection, records: recordsByIds(workspace, collection, prep[field]) })).filter(
    (group) => group.records.length > 0,
  )
  if (groups.length === 0) return <p className="text-muted">{t('interviewPrep.detail.linksEmpty')}</p>
  return (
    <DetailList
      items={groups.map(({ field, collection, records }) => ({
        label: t(`fields.interviewPreparations.${field}`),
        wide: true,
        value: (
          <ul className="tag-list">
            {records.map((record) => (
              <li key={record.id}>
                <Link className="tag tag--link" to={LINK_HREFS[collection](record.id)}>
                  {recordName(record, collection)}
                </Link>
              </li>
            ))}
          </ul>
        ),
      }))}
    />
  )
}

function PrepReviews({ workspace, prep, onAdd }) {
  const reviews = interviewReviewsForPrep(workspace, prep)
  return (
    <>
      <div className="section-heading-row">
        <h2 id="prep-reviews" className="section-title">
          {t('interviewPrep.detail.reviews')}
          {reviews.length > 0 && <span className="section-title-meta">{reviews.length}</span>}
        </h2>
        {onAdd && (
          <Button size="sm" icon={Plus} onClick={onAdd}>
            {t('opportunities.detail.addInterviewReview')}
          </Button>
        )}
      </div>
      {!onAdd ? (
        <p className="text-muted">{t('interviewPrep.detail.reviewsNeedOpportunity')}</p>
      ) : reviews.length === 0 ? (
        <p className="text-muted">{t('interviewPrep.detail.reviewsEmpty')}</p>
      ) : (
        <ul className="related-list">
          {reviews.map((review) => (
            <li key={review.id}>
              <Link className="related-title" to={`/experience?tab=reviews&review=${review.id}`}>
                {describeInterviewStage(review) || t('interviewPrep.detail.reviewFallback')}
              </Link>
              <span className="text-muted">{formatDate(review.date)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
