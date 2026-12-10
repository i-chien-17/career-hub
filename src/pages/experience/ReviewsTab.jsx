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
import { formatDate, formatTimestamp } from '../../utils/format.js'
import PreparePublishingModal from './PreparePublishingModal.jsx'
import ReviewFormModal from './ReviewFormModal.jsx'
import { t } from '../../i18n/index.js'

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
      header: t('experience.columns.companyPosition'),
      primary: true,
      render: (r) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(r)}>
          <span>{r.company}</span>
          {r.position && <span className="record-subtitle">{r.position}</span>}
        </button>
      ),
    },
    { key: 'type', header: t('fields.common.type'), render: (r) => getLabel(REVIEW_TYPES, r.type) },
    { key: 'date', header: t('fields.reviews.date'), render: (r) => formatDate(r.date) },
    {
      key: 'detail',
      header: t('reviews.stagePeriod'),
      render: (r) => (r.type === 'interview' ? describeInterviewStage(r) : r.workPeriod) || <span className="text-muted">—</span>,
    },
    {
      key: 'publish',
      header: t('reviews.publishing'),
      render: (r) => <StatusBadge label={getLabel(PUBLISH_STATUSES, r.publishStatus)} tone={STATUS_TONES.publish[r.publishStatus]} />,
    },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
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
      title={t('experience.tabs.reviews')}
      description={t('reviews.description')}
      addLabel={t('reviews.add')}
      onAdd={dialogs.openCreate}
    >
      <div className="toolbar">
        <FilterSelect label={t('fields.reviews.type')} allLabel={t('reviews.allTypes')} options={REVIEW_TYPES} value={query.type} onChange={(type) => setParam({ type })} />
        <FilterSelect label={t('fields.common.company')} allLabel={t('reviews.allCompanies')} options={companies} value={query.company} onChange={(company) => setParam({ company })} />
        <FilterSelect label={t('fields.reviews.date')} allLabel={t('reviews.anyDate')} options={REVIEW_DATE_FILTERS} value={query.date} onChange={(date) => setParam({ date })} />
        <FilterSelect
          label={t('reviews.publishingStatus')}
          allLabel={t('reviews.allPublishingStatuses')} options={PUBLISH_STATUSES} value={query.publish} onChange={(publish) => setParam({ publish })} />
      </div>

      {filtered && (
        <div className="list-meta">
          <p className="list-count" role="status">
            {t('listPage.showing', { shown: t('records.count.reviews', { count: rows.length }), total: all.length })}
          </p>
          <Button size="sm" variant="ghost" onClick={clearFilters}>
            {t('listPage.clearFilters')}
          </Button>
        </div>
      )}

      <RecordList
        columns={columns}
        rows={rows}
        caption={t('experience.tabs.reviews')}
        emptyState={
          all.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title={t('reviews.emptyTitle')}
              description={t('reviews.emptyText')}
              action={
                <Button variant="primary" onClick={dialogs.openCreate}>
                  {t('reviews.add')}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title={t('reviews.noMatchTitle')}
              description={t('reviews.noMatchText')}
              action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
            />
          )
        }
      />

      <RecordViewModal
        record={viewing}
        title={viewing ? t('reviews.viewTitle', { type: getLabel(REVIEW_TYPES, viewing.type), company: viewing.company }) : ''}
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
              {t('reviews.prepare')}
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
        recordLabel={
          dialogs.deleting
            ? t('reviews.deleteLabel', { type: getLabel(REVIEW_TYPES, dialogs.deleting.type), title: reviewTitle(dialogs.deleting) })
            : ''
        }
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
          label: t('fields.common.relatedOpportunityId'),
          value: opportunity && <Link to={`/opportunities/${opportunity.id}`}>{opportunityLabel(opportunity)}</Link>,
        },
        { label: t('fields.reviews.stage'), value: review.stage },
        { label: t('fields.reviews.round'), value: review.round },
        { label: t('fields.reviews.format'), value: review.format && getLabel(INTERVIEW_FORMATS, review.format) },
        { label: t('fields.reviews.process'), value: review.process, wide: true },
        { label: t('fields.reviews.questions'), value: review.questions.length > 0 && <BulletList items={review.questions} />, wide: true },
      ]
    : [
        { label: t('fields.reviews.workPeriod'), value: review.workPeriod },
        { label: t('fields.reviews.roleDescription'), value: review.roleDescription, wide: true },
      ]

  return (
    <DetailList
      items={[
        ...items,
        { label: t('fields.reviews.highlights'), value: review.highlights, wide: true },
        { label: t('fields.common.reflection'), value: review.reflection, wide: true },
        { label: t('fields.reviews.advice'), value: review.advice, wide: true },
        { label: t('fields.common.tags'), value: review.tags.length > 0 && <TagList tags={review.tags} />, wide: true },
        { label: t('fields.reviews.publishStatus'), value: getLabel(PUBLISH_STATUSES, review.publishStatus) },
        { label: t('fields.reviews.publishPlatform'), value: review.publishPlatform },
        { label: t('fields.reviews.publishUrl'), value: review.publishUrl && <ExternalLink href={review.publishUrl} /> },
        { label: t('fields.reviews.publishedDate'), value: formatDate(review.publishedDate) },
        { label: t('listPage.columns.lastUpdated'), value: formatTimestamp(review.updatedAt) },
      ]}
    />
  )
}
