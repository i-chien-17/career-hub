import { ArrowLeft, CalendarDays, FileSearch, MessagesSquare, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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
import { useWorkspace } from '../../state/useWorkspace.js'
import { compareDateStrings, getLocalToday } from '../../utils/date.js'
import { describeDeadline, formatDate, formatTimestamp } from '../../utils/format.js'
import ReviewFormModal from '../experience/ReviewFormModal.jsx'
import EvaluationSection from './EvaluationSection.jsx'
import OpportunityFormModal from './OpportunityFormModal.jsx'

export default function OpportunityDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [editing, setEditing] = useState(null) // null: closed; 'details' | 'evaluation': where the form starts
  const [deleting, setDeleting] = useState(false)
  const [addingReview, setAddingReview] = useState(false)

  const opportunity = workspace.opportunities.find((o) => o.id === id)

  if (!opportunity) {
    return (
      <>
        <PageHeader title="Opportunity Details" />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title="Opportunity not found"
            description="It may have been deleted, or it belongs to the other workspace."
            action={
              <Link className="btn btn--secondary btn--md" to="/opportunities">
                Back to Opportunities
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
  const weights = weightsOf(workspace)
  const score = computePriorityScore(opportunity, weights)

  return (
    <>
      <Link className="back-link" to="/opportunities">
        <ArrowLeft size={16} aria-hidden="true" />
        Opportunities
      </Link>

      <PageHeader
        title={opportunity.company}
        description={opportunity.position}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setEditing('details')}>
              Edit
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>
              Delete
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
          Priority <ScoreBadge score={score} size="sm" />
        </span>
        {opportunity.deadline && (
          <span>
            Deadline {formatDate(opportunity.deadline)}
            {deadlineHint && (
              <span className={`deadline-hint deadline-hint--${deadlineHint.tone}`}> · {deadlineHint.label}</span>
            )}
          </span>
        )}
        {opportunity.jobUrl && <ExternalLink href={opportunity.jobUrl}>Job posting</ExternalLink>}
      </div>

      <div className="detail-layout">
        <section className="card detail-section" aria-labelledby="job-info">
          <h2 id="job-info" className="section-title">
            Job information
          </h2>
          <DetailList
            items={[
              { label: 'Location', value: opportunity.location },
              { label: 'Work mode', value: getLabel(WORK_MODES, opportunity.workMode) },
              { label: 'Source', value: opportunity.source },
              {
                label: 'Source URL',
                value: opportunity.sourceUrl && <ExternalLink href={opportunity.sourceUrl} />,
              },
              {
                label: 'Job URL',
                value: opportunity.jobUrl && <ExternalLink href={opportunity.jobUrl} />,
              },
              { label: 'Posted date', value: formatDate(opportunity.postedDate) },
              { label: 'Deadline', value: formatDate(opportunity.deadline) },
              { label: 'Description', value: opportunity.description, wide: true },
              { label: 'Requirements', value: opportunity.requirements, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="application-info">
          <h2 id="application-info" className="section-title">
            Application
          </h2>
          <DetailList
            items={[
              { label: 'Applied date', value: formatDate(opportunity.appliedDate) },
              {
                label: 'Resume version',
                value: resume && <Link to={`/experience?tab=resumes&resume=${resume.id}`}>{resume.name}</Link>,
              },
              { label: 'Cover letter notes', value: opportunity.coverLetterNotes, wide: true },
              { label: 'Result', value: opportunity.result, wide: true },
            ]}
          />
        </section>

        <EvaluationSection opportunity={opportunity} weights={weights} onEvaluate={() => setEditing('evaluation')} />

        <section className="card detail-section" aria-labelledby="notes-info">
          <h2 id="notes-info" className="section-title">
            Notes and tags
          </h2>
          <DetailList
            items={[
              { label: 'Notes', value: opportunity.notes, wide: true },
              { label: 'Tags', value: opportunity.tags.length > 0 && <TagList tags={opportunity.tags} />, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="related-reviews">
          <div className="section-heading-row">
            <h2 id="related-reviews" className="section-title">
              Related reviews
            </h2>
            <Button size="sm" icon={Plus} onClick={() => setAddingReview(true)}>
              Add Interview Review
            </Button>
          </div>
          {reviews.length ? (
            <ul className="related-list">
              {reviews.map((review) => (
                <li key={review.id}>
                  <Link className="related-title" to={`/experience?tab=reviews&review=${review.id}`}>
                    {getLabel(REVIEW_TYPES, review.type)} review
                    {describeInterviewStage(review) ? ` · ${describeInterviewStage(review)}` : ''}
                  </Link>
                  <span className="text-muted">{formatDate(review.date)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact icon={MessagesSquare} title="No linked reviews" description="Interview reviews linked to this opportunity will appear here." />
          )}
        </section>

        <section className="card detail-section" aria-labelledby="related-events">
          <h2 id="related-events" className="section-title">
            Related calendar events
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
            <EmptyState compact icon={CalendarDays} title="No linked events" description="Calendar events linked to this opportunity will appear here." />
          )}
        </section>
      </div>

      <p className="record-timestamps text-muted">
        Added {formatTimestamp(opportunity.createdAt)} · Last updated {formatTimestamp(opportunity.updatedAt)}
      </p>

      {editing && (
        <OpportunityFormModal
          record={opportunity}
          startAt={editing === 'evaluation' ? 'evaluation' : undefined}
          onClose={() => setEditing(null)}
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
        recordNoun="opportunity"
        recordLabel={opportunityLabel(opportunity)}
        onCancel={() => setDeleting(false)}
        onDeleted={() => navigate('/opportunities', { replace: true })}
      />
    </>
  )
}
