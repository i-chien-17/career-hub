import { MessagesSquare, Send, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import BulletList from '../../components/ui/BulletList.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import TagList from '../../components/ui/TagList.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import RecordViewModal from '../../components/workspace/RecordViewModal.jsx'
import TabSection from '../../components/workspace/TabSection.jsx'
import { INTERVIEW_FORMATS, PUBLISH_STATUSES, REVIEW_TYPES, STATUS_TONES, getLabel } from '../../data/schema.js'
import { useRecordDialogs } from '../../hooks/useRecordDialogs.js'
import { opportunityLabel } from '../../selectors/opportunities.js'
import {
  REVIEW_DATE_FILTERS,
  describeInterviewStage,
  filterReviews,
  listReviewCompanies,
  parseReviewQuery,
  reviewTitle,
  sortReviews,
} from '../../selectors/reviews.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { addDays, getLocalToday } from '../../utils/date.js'
import { formatDate, formatTimestamp, pluralize } from '../../utils/format.js'
import PreparePublishingModal from './PreparePublishingModal.jsx'
import ReviewFormModal from './ReviewFormModal.jsx'

const FILTER_KEYS = ['type', 'company', 'date', 'publish']

/**
 * Interview and work reviews (03 §3.4). Filters and the open review
 * (`?review=<id>`) live in the URL, so Opportunity details can link here.
 */
export default function ReviewsTab() {
  const { workspace } = useWorkspace()
  const [searchParams, setSearchParams] = useSearchParams()
  const [publishingId, setPublishingId] = useState(null)

  const setParam = (changes) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }

  const dialogs = useRecordDialogs('reviews', {
    view: { id: searchParams.get('review'), setId: (id) => setParam({ review: id }) },
  })

  const query = parseReviewQuery(searchParams)
  const all = workspace.reviews
  const rows = sortReviews(filterReviews(all, query, getLocalToday(), addDays))
  const companies = listReviewCompanies(all).map((name) => ({ value: name, label: name }))
  const filtered = FILTER_KEYS.some((key) => query[key])
  const clearFilters = () => setParam(Object.fromEntries(FILTER_KEYS.map((key) => [key, ''])))

  const opportunityFor = (review) => workspace.opportunities.find((o) => o.id === review.opportunityId)
  const publishing = publishingId ? all.find((r) => r.id === publishingId) : null

  const columns = [
    {
      key: 'company',
      header: 'Company and position',
      primary: true,
      render: (r) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(r)}>
          <span>{r.company}</span>
          {r.position && <span className="record-subtitle">{r.position}</span>}
        </button>
      ),
    },
    { key: 'type', header: 'Type', render: (r) => getLabel(REVIEW_TYPES, r.type) },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
    {
      key: 'detail',
      header: 'Stage / period',
      render: (r) => (r.type === 'interview' ? describeInterviewStage(r) : r.workPeriod) || <span className="text-muted">—</span>,
    },
    {
      key: 'publish',
      header: 'Publishing',
      render: (r) => <StatusBadge label={getLabel(PUBLISH_STATUSES, r.publishStatus)} tone={STATUS_TONES.publish[r.publishStatus]} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      actions: true,
      render: (r) => (
        <RowActions recordLabel={reviewTitle(r)} onView={() => dialogs.openView(r)} onEdit={() => dialogs.openEdit(r)} onDelete={() => dialogs.openDelete(r)} />
      ),
    },
  ]

  const viewing = dialogs.viewing
  const viewingOpportunity = viewing && opportunityFor(viewing)

  return (
    <TabSection
      title="Reviews"
      description="Interview and work reviews. Keep your original notes; prepare a shareable copy when you are ready."
      addLabel="Add Review"
      onAdd={dialogs.openCreate}
    >
      <div className="toolbar">
        <FilterSelect label="Review type" allLabel="All types" options={REVIEW_TYPES} value={query.type} onChange={(type) => setParam({ type })} />
        <FilterSelect label="Company" allLabel="All companies" options={companies} value={query.company} onChange={(company) => setParam({ company })} />
        <FilterSelect label="Date" allLabel="Any date" options={REVIEW_DATE_FILTERS} value={query.date} onChange={(date) => setParam({ date })} />
        <FilterSelect label="Publishing status" allLabel="All publishing statuses" options={PUBLISH_STATUSES} value={query.publish} onChange={(publish) => setParam({ publish })} />
      </div>

      {filtered && (
        <div className="list-meta">
          <p className="list-count" role="status">
            Showing {pluralize(rows.length, 'review')} of {all.length}
          </p>
          <Button size="sm" variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      )}

      <RecordList
        columns={columns}
        rows={rows}
        caption="Reviews"
        emptyState={
          all.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="No reviews yet"
              description="Record an interview round or reflect on a work experience."
              action={
                <Button variant="primary" onClick={dialogs.openCreate}>
                  Add Review
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No matching reviews"
              description="Try different filters."
              action={<Button onClick={clearFilters}>Clear filters</Button>}
            />
          )
        }
      />

      <RecordViewModal
        record={viewing}
        title={viewing ? `${getLabel(REVIEW_TYPES, viewing.type)} review — ${viewing.company}` : ''}
        description={viewing ? [viewing.position, formatDate(viewing.date)].filter(Boolean).join(' · ') : undefined}
        onClose={dialogs.closeView}
        onEdit={dialogs.openEdit}
        onDelete={dialogs.openDelete}
        extraActions={
          viewing && (
            <Button
              icon={Send}
              onClick={() => {
                setPublishingId(viewing.id)
                dialogs.closeView()
              }}
            >
              Prepare for Publishing
            </Button>
          )
        }
      >
        {viewing && <ReviewDetails review={viewing} opportunity={viewingOpportunity} />}
      </RecordViewModal>

      {publishing && <PreparePublishingModal review={publishing} onClose={() => setPublishingId(null)} />}

      {dialogs.formOpen && <ReviewFormModal record={dialogs.formRecord} onClose={dialogs.closeForm} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="reviews"
        record={dialogs.deleting}
        recordNoun="review"
        recordLabel={dialogs.deleting ? `${getLabel(REVIEW_TYPES, dialogs.deleting.type)} review · ${reviewTitle(dialogs.deleting)}` : ''}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}

function ReviewDetails({ review, opportunity }) {
  const isInterview = review.type === 'interview'
  const items = isInterview
    ? [
        {
          label: 'Related opportunity',
          value: opportunity && <Link to={`/opportunities/${opportunity.id}`}>{opportunityLabel(opportunity)}</Link>,
        },
        { label: 'Stage', value: review.stage },
        { label: 'Round', value: review.round },
        { label: 'Format', value: review.format && getLabel(INTERVIEW_FORMATS, review.format) },
        { label: 'Process', value: review.process, wide: true },
        { label: 'Questions', value: review.questions.length > 0 && <BulletList items={review.questions} />, wide: true },
      ]
    : [
        { label: 'Work period', value: review.workPeriod },
        { label: 'Work experience', value: review.roleDescription, wide: true },
      ]

  return (
    <DetailList
      items={[
        ...items,
        { label: 'Highlights', value: review.highlights, wide: true },
        { label: 'Reflection', value: review.reflection, wide: true },
        { label: 'Advice', value: review.advice, wide: true },
        { label: 'Tags', value: review.tags.length > 0 && <TagList tags={review.tags} />, wide: true },
        { label: 'Publish status', value: getLabel(PUBLISH_STATUSES, review.publishStatus) },
        { label: 'Platform', value: review.publishPlatform },
        { label: 'Published URL', value: review.publishUrl && <ExternalLink href={review.publishUrl} /> },
        { label: 'Published date', value: formatDate(review.publishedDate) },
        { label: 'Last updated', value: formatTimestamp(review.updatedAt) },
      ]}
    />
  )
}
