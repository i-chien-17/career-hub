import { ArrowLeft, CalendarDays, ClipboardCheck, FileSearch, MessagesSquare, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { taxonomyHref } from '../../selectors/taxonomy.js'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import TagList from '../../components/ui/TagList.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import {
  EVENT_STATUSES,
  EVENT_TYPES,
  INTERVIEW_PREP_STATUSES,
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_STATUSES,
  REVIEW_TYPES,
  STATUS_TONES,
  WORK_MODES,
  getLabel,
  isTerminalStatus,
} from '../../data/schema.js'
import { computePriorityScore, weightsOf } from '../../selectors/evaluation.js'
import { opportunityLabel } from '../../selectors/opportunities.js'
import { describeInterviewStage } from '../../selectors/reviews.js'
import { prepDefaultsFromOpportunity, prepHref, prepProgress, prepsForOpportunity } from '../../selectors/interviewPrep.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { compareDateStrings, getLocalToday } from '../../utils/date.js'
import { describeDeadline, formatDate, formatTimestamp } from '../../utils/format.js'
import ReviewFormModal from '../experience/ReviewFormModal.jsx'
import InterviewPrepFormModal from '../interviewPrep/InterviewPrepFormModal.jsx'
import EvaluationSection from './EvaluationSection.jsx'
import OpportunityFormModal from './OpportunityFormModal.jsx'
import { t } from '../../i18n/index.js'

export default function OpportunityDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [editing, setEditing] = useState(null) // null: closed; 'details' | 'evaluation': where the form starts
  const [deleting, setDeleting] = useState(false)
  const [addingReview, setAddingReview] = useState(false)
  const [addingPrep, setAddingPrep] = useState(false)

  const opportunity = workspace.opportunities.find((o) => o.id === id)

  if (!opportunity) {
    return (
      <>
        <PageHeader title={t('opportunities.detail.title')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('opportunities.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to="/opportunities">
                {t('opportunities.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const today = getLocalToday()
  const resume = workspace.resumeVersions.find((r) => r.id === opportunity.resumeVersionId)
  const reviews = workspace.reviews
    .filter((r) => r.opportunityId === id)
    .sort((a, b) => compareDateStrings(b.date, a.date))
  const events = workspace.calendarEvents
    .filter((e) => e.relatedOpportunityId === id)
    .sort((a, b) => compareDateStrings(a.startDate, b.startDate))
  const deadlineHint = isTerminalStatus(opportunity.status) ? null : describeDeadline(opportunity.deadline, today)
  const preps = prepsForOpportunity(workspace, id)
  const weights = weightsOf(workspace)
  const score = computePriorityScore(opportunity, weights)

  return (
    <>
      <Link className="back-link" to="/opportunities">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('opportunities.title')}
      </Link>

      <PageHeader
        title={opportunity.company}
        description={opportunity.position}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setEditing('details')}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="detail-summary">
        <StatusBadge
          label={getLabel(OPPORTUNITY_STATUSES, opportunity.status)}
          tone={STATUS_TONES.opportunity[opportunity.status]}
        />
        <span>{getLabel(OPPORTUNITY_CATEGORIES, opportunity.category)}</span>
        <span className="detail-summary-score">
          {t('opportunities.detail.priority')} <ScoreBadge score={score} size="sm" />
        </span>
        {opportunity.deadline && (
          <span>
            {t('opportunities.detail.deadline', { date: formatDate(opportunity.deadline) })}
            {deadlineHint && (
              <span className={`deadline-hint deadline-hint--${deadlineHint.tone}`}> · {deadlineHint.label}</span>
            )}
          </span>
        )}
        {opportunity.jobUrl && <ExternalLink href={opportunity.jobUrl}>{t('opportunities.detail.jobPosting')}</ExternalLink>}
      </div>

      <div className="detail-layout">
        <section className="card detail-section" aria-labelledby="job-info">
          <h2 id="job-info" className="section-title">
            {t('opportunities.detail.jobInfo')}
          </h2>
          <DetailList
            items={[
              // V0.4 D2: linked Company / Role records (the text above stays as written on the posting).
              ...[
                ['companies', 'companyId'],
                ['roles', 'roleId'],
              ].map(([collection, field]) => {
                const linked = workspace[collection].find((r) => r.id === opportunity[field])
                return {
                  label: t(`fields.opportunities.${field}`),
                  value: linked && <Link to={taxonomyHref(collection, linked.id)}>{linked.name}</Link>,
                }
              }),
              { label: t('fields.common.location'), value: opportunity.location },
              { label: t('fields.opportunities.workMode'), value: getLabel(WORK_MODES, opportunity.workMode) },
              { label: t('fields.common.source'), value: opportunity.source },
              {
                label: t('fields.common.sourceUrl'),
                value: opportunity.sourceUrl && <ExternalLink href={opportunity.sourceUrl} />,
              },
              {
                label: t('fields.opportunities.jobUrl'),
                value: opportunity.jobUrl && <ExternalLink href={opportunity.jobUrl} />,
              },
              { label: t('fields.opportunities.postedDate'), value: formatDate(opportunity.postedDate) },
              { label: t('fields.opportunities.deadline'), value: formatDate(opportunity.deadline) },
              { label: t('fields.common.description'), value: opportunity.description, wide: true },
              { label: t('fields.opportunities.requirements'), value: opportunity.requirements, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="application-info">
          <h2 id="application-info" className="section-title">
            {t('opportunities.form.application')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.opportunities.appliedDate'), value: formatDate(opportunity.appliedDate) },
              {
                label: t('fields.common.resumeVersionId'),
                value: resume && <Link to={`/experience?tab=resumes&resume=${resume.id}`}>{resume.name}</Link>,
              },
              { label: t('fields.opportunities.coverLetterNotes'), value: opportunity.coverLetterNotes, wide: true },
              { label: t('fields.opportunities.result'), value: opportunity.result, wide: true },
            ]}
          />
        </section>

        <EvaluationSection opportunity={opportunity} weights={weights} onEvaluate={() => setEditing('evaluation')} />

        <section className="card detail-section" aria-labelledby="notes-info">
          <h2 id="notes-info" className="section-title">
            {t('opportunities.detail.notesAndTags')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.common.notes'), value: opportunity.notes, wide: true },
              { label: t('fields.common.tags'), value: opportunity.tags.length > 0 && <TagList tags={opportunity.tags} />, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="related-preps">
          <div className="section-heading-row">
            <h2 id="related-preps" className="section-title">
              {t('opportunities.detail.interviewPrep')}
            </h2>
            <Button size="sm" icon={Plus} onClick={() => setAddingPrep(true)}>
              {t('opportunities.detail.startInterviewPrep')}
            </Button>
          </div>
          {preps.length ? (
            <ul className="related-list">
              {preps.map((prep) => (
                <li key={prep.id}>
                  <Link className="related-title" to={prepHref(prep.id)}>
                    {prep.title}
                  </Link>
                  <span className="text-muted">
                    {getLabel(INTERVIEW_PREP_STATUSES, prep.status)} · {t('interviewPrep.progressSummary', prepProgress(prep))}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              compact
              icon={ClipboardCheck}
              title={t('opportunities.detail.noPrepTitle')}
              description={t('opportunities.detail.noPrepText')}
            />
          )}
        </section>

        <section className="card detail-section" aria-labelledby="related-reviews">
          <div className="section-heading-row">
            <h2 id="related-reviews" className="section-title">
              {t('opportunities.detail.relatedReviews')}
            </h2>
            <Button size="sm" icon={Plus} onClick={() => setAddingReview(true)}>
              {t('opportunities.detail.addInterviewReview')}
            </Button>
          </div>
          {reviews.length ? (
            <ul className="related-list">
              {reviews.map((review) => (
                <li key={review.id}>
                  <Link className="related-title" to={`/experience?tab=reviews&review=${review.id}`}>
                    {t('opportunities.detail.reviewLink', { type: getLabel(REVIEW_TYPES, review.type) })}
                    {describeInterviewStage(review) ? ` · ${describeInterviewStage(review)}` : ''}
                  </Link>
                  <span className="text-muted">{formatDate(review.date)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact icon={MessagesSquare} 
              title={t('opportunities.detail.noReviewsTitle')}
              description={t('opportunities.detail.noReviewsText')}
            />
          )}
        </section>

        <section className="card detail-section" aria-labelledby="related-events">
          <h2 id="related-events" className="section-title">
            {t('opportunities.detail.relatedEvents')}
          </h2>
          {events.length ? (
            <ul className="related-list">
              {events.map((event) => (
                <li key={event.id}>
                  <Link className="related-title" to={`/calendar?month=${event.startDate.slice(0, 7)}&event=${event.id}`}>
                    {event.title}
                  </Link>
                  <span className="text-muted">
                    {getLabel(EVENT_TYPES, event.type)} · {formatDate(event.startDate)}
                    {event.allDay || !event.startTime ? '' : ` ${event.startTime}`}
                    {event.status !== 'upcoming' ? ` · ${getLabel(EVENT_STATUSES, event.status)}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact icon={CalendarDays} 
              title={t('opportunities.detail.noEventsTitle')}
              description={t('opportunities.detail.noEventsText')}
            />
          )}
        </section>
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(opportunity.createdAt), updated: formatTimestamp(opportunity.updatedAt) })}
      </p>

      {editing && (
        <OpportunityFormModal
          record={opportunity}
          startAt={editing === 'evaluation' ? 'evaluation' : undefined}
          onClose={() => setEditing(null)}
        />
      )}

      {addingPrep && (
        <InterviewPrepFormModal
          record={null}
          defaults={prepDefaultsFromOpportunity(opportunity)}
          note={t('interviewPrep.fromOpportunity')}
          onSaved={(saved) => navigate(prepHref(saved.id))}
          onClose={() => setAddingPrep(false)}
        />
      )}

      {addingReview && (
        <ReviewFormModal
          record={null}
          defaults={{ type: 'interview', opportunityId: opportunity.id, company: opportunity.company, position: opportunity.position }}
          onClose={() => setAddingReview(false)}
        />
      )}

      <DeleteRecordDialog
        open={deleting}
        collection="opportunities"
        record={opportunity}
        recordLabel={opportunityLabel(opportunity)}
        onCancel={() => setDeleting(false)}
        onDeleted={() => navigate('/opportunities', { replace: true })}
      />
    </>
  )
}
