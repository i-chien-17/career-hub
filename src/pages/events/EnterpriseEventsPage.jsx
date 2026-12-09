import { Building2, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { ENTERPRISE_EVENT_STATUSES, ENTERPRISE_EVENT_TYPES, getLabel } from '../../data/schema.js'
import {
  DEFAULT_EVENT_QUERY,
  WHEN_FILTERS,
  filterEnterpriseEvents,
  formatEventDates,
  formatEventTime,
  hasActiveEventFilters,
  listOrganizers,
  parseEventQuery,
  sortEnterpriseEvents,
  toEventSearchParams,
} from '../../selectors/enterpriseEvents.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { pluralize } from '../../utils/format.js'
import EnterpriseEventFormModal from './EnterpriseEventFormModal.jsx'
import EventStatusSelect from './EventStatusSelect.jsx'
import RegistrationCell from './RegistrationCell.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'

/**
 * Enterprise Events list (V0.2 §3.3). Filters live in the URL:
 * ?q= &type= &status= &organizer= &when=upcoming|past
 */
export default function EnterpriseEventsPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new, object: edit
  const [deleting, setDeleting] = useState(null)

  const today = getLocalToday()
  const query = parseEventQuery(searchParams)
  const all = workspace.enterpriseEvents
  const rows = sortEnterpriseEvents(filterEnterpriseEvents(all, query, today), today)
  const organizers = listOrganizers(all)
  // The organizer filter is case-insensitive; show the listed spelling, and keep
  // an organizer from the URL selectable even when no event has it any more.
  const organizerValue =
    organizers.find((name) => name.toLocaleLowerCase() === query.organizer.trim().toLocaleLowerCase()) ?? query.organizer
  const organizerOptions = (organizerValue && !organizers.includes(organizerValue) ? [...organizers, organizerValue] : organizers).map(
    (name) => ({ value: name, label: name }),
  )

  const updateQuery = (changes) => setSearchParams(toEventSearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () => setSearchParams(toEventSearchParams(DEFAULT_EVENT_QUERY), { replace: true })
  const filtered = hasActiveEventFilters(query)

  const columns = [
    {
      key: 'title',
      header: 'Event',
      primary: true,
      render: (e) => (
        <Link className="record-link record-link--stacked" to={`/events/${e.id}`}>
          <span>{e.title}</span>
          {e.organizer && <span className="record-subtitle">{e.organizer}</span>}
        </Link>
      ),
    },
    { key: 'type', header: 'Type', render: (e) => getLabel(ENTERPRISE_EVENT_TYPES, e.type) },
    {
      key: 'date',
      header: 'Date',
      render: (e) => (
        <span className="deadline">
          <span>{formatEventDates(e)}</span>
          <span className="text-muted">{formatEventTime(e)}</span>
        </span>
      ),
    },
    { key: 'registration', header: 'Registration deadline', render: (e) => <RegistrationCell event={e} today={today} /> },
    { key: 'status', header: 'Status', render: (e) => <EventStatusSelect event={e} /> },
    {
      key: 'actions',
      header: 'Actions',
      actions: true,
      render: (e) => (
        <RowActions recordLabel={e.title} onView={() => navigate(`/events/${e.id}`)} onEdit={() => setFormRecord(e)} onDelete={() => setDeleting(e)} />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Enterprise Events"
        description="Briefings, career fairs, company visits, and workshops. They also appear on the calendar."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
            Add Event
          </Button>
        }
      />

      <TipBanner id={TIP_IDS.events} title="Enterprise events and the calendar" learnMoreTo="/help#calendar-and-events">
        Events you add here, and their registration deadlines, show up on the Career Calendar automatically. Use your notes for
        preparation before the event and your reflection afterwards.
      </TipBanner>

      <div className="list-panel">
        <div className="toolbar">
          <SearchInput
            label="Search events"
            placeholder="Search title, organizer, location, or notes…"
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect label="Date" allLabel="All dates" options={WHEN_FILTERS} value={query.when} onChange={(when) => updateQuery({ when })} />
          <FilterSelect
            label="Organizer"
            allLabel="All organizers"
            options={organizerOptions}
            value={organizerValue}
            onChange={(organizer) => updateQuery({ organizer })}
          />
          <FilterSelect label="Type" allLabel="All types" options={ENTERPRISE_EVENT_TYPES} value={query.type} onChange={(type) => updateQuery({ type })} />
          <FilterSelect
            label="Status"
            allLabel="All statuses"
            options={ENTERPRISE_EVENT_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            <p className="list-count" role="status">
              Showing {pluralize(rows.length, 'event')} of {all.length}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption="Enterprise events"
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No enterprise events yet"
                description="Add a company briefing, career fair, or workshop you plan to attend."
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    Add Event
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title="No matching events"
                description="Try a different search or clear the filters."
                action={<Button onClick={clearFilters}>Clear filters</Button>}
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && <EnterpriseEventFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="enterpriseEvents"
        record={deleting}
        recordNoun="event"
        recordLabel={deleting?.title ?? ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
