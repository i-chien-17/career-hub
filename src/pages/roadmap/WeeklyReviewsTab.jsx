import { NotebookPen } from 'lucide-react'
import { useState } from 'react'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { sortWeeklyReviews, weekRange, weekStartOf } from '../../selectors/weeklyReviews.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { formatDate } from '../../utils/format.js'
import WeeklyReviewFormModal from './WeeklyReviewFormModal.jsx'
import { t } from '../../i18n/index.js'

const FIELDS = ['accomplishments', 'unfinished', 'blockers', 'nextFocus', 'notes']

/** Weekly reviews (V0.4 FR-RM-09 – FR-RM-11), latest week first. */
export default function WeeklyReviewsTab({ formRecord, onForm: setFormRecord, addButton }) {
  const { workspace } = useWorkspace()
  const [deleting, setDeleting] = useState(null)
  const reviews = sortWeeklyReviews(workspace.weeklyReviews)
  const thisWeek = weekStartOf(getLocalToday())
  const weekLabel = (review) => {
    const { start, end } = weekRange(review.weekStart)
    return t('weeklyReview.weekOf', { start: formatDate(start), end: formatDate(end) })
  }

  return (
    <>
      <p className="section-description">{t('weeklyReview.description')}</p>

      {reviews.length === 0 ? (
        <div className="card">
          <EmptyState icon={NotebookPen} title={t('weeklyReview.emptyTitle')} description={t('weeklyReview.emptyText')} action={addButton} />
        </div>
      ) : (
        <ul className="goal-list" aria-label={t('weeklyReview.caption')}>
          {reviews.map((review) => {
            const filled = FIELDS.filter((field) => review[field])
            return (
              <li key={review.id} className="card goal-card weekly-review">
                <div className="goal-card-header">
                  <h2 className="goal-card-title">
                    {weekLabel(review)}
                    {review.weekStart === thisWeek && <span className="section-title-meta">{t('weeklyReview.thisWeek')}</span>}
                  </h2>
                  <RowActions recordLabel={weekLabel(review)} onEdit={() => setFormRecord(review)} onDelete={() => setDeleting(review)} />
                </div>
                {filled.length ? (
                  <DetailList
                    items={filled.map((field) => ({
                      label: t(field === 'notes' ? 'fields.common.notes' : `fields.weeklyReviews.${field}`),
                      value: review[field],
                      wide: true,
                    }))}
                  />
                ) : (
                  <p className="text-muted">{t('weeklyReview.nothingWritten')}</p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {formRecord !== undefined && <WeeklyReviewFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="weeklyReviews"
        record={deleting}
        recordLabel={deleting ? weekLabel(deleting) : ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
