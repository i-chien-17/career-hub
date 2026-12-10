import { ArrowLeft, CalendarDays, FileSearch, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import TagList from '../../components/ui/TagList.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { ENTERPRISE_EVENT_TYPES, getLabel } from '../../data/schema.js'
import { formatEventDates, formatEventTime } from '../../selectors/enterpriseEvents.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { formatTimestamp } from '../../utils/format.js'
import EnterpriseEventFormModal from './EnterpriseEventFormModal.jsx'
import EventStatusSelect from './EventStatusSelect.jsx'
import RegistrationCell from './RegistrationCell.jsx'
import { t } from '../../i18n/index.js'

/** Enterprise event details (V0.2 §3.3). Calendar items for the event link here. */
export default function EnterpriseEventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const event = workspace.enterpriseEvents.find((e) => e.id === id)

  if (!event) {
    return (
      <>
        <PageHeader title={t('events.detail.title')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('events.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to="/events">
                {t('events.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const today = getLocalToday()
  const typeLabel = getLabel(ENTERPRISE_EVENT_TYPES, event.type)

  return (
    <>
      <Link className="back-link" to="/events">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('events.title')}
      </Link>

      <PageHeader
        title={event.title}
        description={[event.organizer, typeLabel].filter(Boolean).join(' · ')}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setEditing(true)}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="detail-summary">
        <span>
          {formatEventDates(event)} · {formatEventTime(event)}
        </span>
        <EventStatusSelect event={event} />
        <Link className="detail-summary-link" to={`/calendar?month=${event.startDate.slice(0, 7)}`}>
          <CalendarDays size={16} aria-hidden="true" />
          {t('events.detail.viewInCalendar')}
        </Link>
      </div>

      {event.sourceUrl && (
        <p className="source-link">
          <span className="source-link-label">{t('detail.sourceLink')}</span>
          <ExternalLink href={event.sourceUrl} />
        </p>
      )}

      <div className="detail-layout detail-layout--stack">
        <section className="card detail-section" aria-labelledby="event-details">
          <h2 id="event-details" className="section-title">
            {t('forms.sections.details')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.enterpriseEvents.type'), value: typeLabel },
              { label: t('fields.enterpriseEvents.organizer'), value: event.organizer },
              { label: t('forms.date'), value: formatEventDates(event) },
              { label: t('forms.time'), value: formatEventTime(event) },
              { label: t('fields.common.location'), value: event.location, wide: true },
              {
                label: t('fields.enterpriseEvents.registrationDeadline'),
                value: event.registrationDeadline && <RegistrationCell event={event} today={today} />,
              },
              { label: t('fields.common.notes'), value: event.notes, wide: true },
              { label: t('fields.common.tags'), value: event.tags.length > 0 && <TagList tags={event.tags} />, wide: true },
            ]}
          />
        </section>
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(event.createdAt), updated: formatTimestamp(event.updatedAt) })}
      </p>

      {editing && <EnterpriseEventFormModal record={event} onClose={() => setEditing(false)} />}

      <DeleteRecordDialog
        open={deleting}
        collection="enterpriseEvents"
        record={event}
        recordLabel={event.title}
        onCancel={() => setDeleting(false)}
        onDeleted={() => navigate('/events', { replace: true })}
      />
    </>
  )
}
