import { Building2, Plus, SearchX, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import AiImportFlow from '../aiImport/AiImportFlow.jsx'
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
import EnterpriseEventFormModal from './EnterpriseEventFormModal.jsx'
import EventStatusSelect from './EventStatusSelect.jsx'
import RegistrationCell from './RegistrationCell.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'
import { t } from '../../i18n/index.js'

/**
 * Enterprise Events list (V0.2 §3.3). Filters live in the URL:
 * ?q= &type= &status= &organizer= &when=upcoming|past
 */
export default function EnterpriseEventsPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new, object: edit
  const [aiImporting, setAiImporting] = useState(false)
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
      header: t('events.columns.event'),
      primary: true,
      render: (e) => (
        <Link className="record-link record-link--stacked" to={`/events/${e.id}`}>
          <span>{e.title}</span>
          {e.organizer && <span className="record-subtitle">{e.organizer}</span>}
        </Link>
      ),
    },
    { key: 'type', header: t('events.columns.type'), render: (e) => getLabel(ENTERPRISE_EVENT_TYPES, e.type) },
    {
      key: 'date',
      header: t('forms.date'),
      render: (e) => (
        <span className="deadline">
          <span>{formatEventDates(e)}</span>
          <span className="text-muted">{formatEventTime(e)}</span>
        </span>
      ),
    },
    {
      key: 'registration',
      header: t('fields.enterpriseEvents.registrationDeadline'), render: (e) => <RegistrationCell event={e} today={today} />,
    },
    { key: 'status', header: t('fields.common.status'), render: (e) => <EventStatusSelect event={e} /> },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (e) => (
        <RowActions recordLabel={e.title} onView={() => navigate(`/events/${e.id}`)} onEdit={() => setFormRecord(e)} onDelete={() => setDeleting(e)} />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title={t('events.title')}
        description={t('events.description')}
        actions={
          <>
            <Button icon={Sparkles} onClick={() => setAiImporting(true)}>
              {t('aiImport.open')}
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
              {t('events.add')}
            </Button>
          </>
        }
      />

      <TipBanner id={TIP_IDS.events} title={t('events.tipTitle')} learnMoreTo="/help#calendar-and-events">
        {t('events.tipBody')}
      </TipBanner>

      <div className="list-panel">
        <div className="toolbar">
          <SearchInput
            label={t('events.searchLabel')}
            placeholder={t('events.searchPlaceholder')}
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label={t('forms.date')}
            allLabel={t('events.allDates')} options={WHEN_FILTERS} value={query.when} onChange={(when) => updateQuery({ when })} />
          <FilterSelect
            label={t('events.organizer')}
            allLabel={t('events.allOrganizers')}
            options={organizerOptions}
            value={organizerValue}
            onChange={(organizer) => updateQuery({ organizer })}
          />
          <FilterSelect
            label={t('events.columns.type')}
            allLabel={t('events.allTypes')} options={ENTERPRISE_EVENT_TYPES} value={query.type} onChange={(type) => updateQuery({ type })} />
          <FilterSelect
            label={t('fields.common.status')}
            allLabel={t('events.allStatuses')}
            options={ENTERPRISE_EVENT_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.enterpriseEvents', { count: rows.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t('events.caption')}
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={Building2}
                title={t('events.emptyTitle')}
                description={t('events.emptyText')}
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    {t('events.add')}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t('events.noMatchTitle')}
                description={t('listPage.noMatchText')}
                action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && <EnterpriseEventFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      {aiImporting && <AiImportFlow initialType="enterpriseEvents" onClose={() => setAiImporting(false)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="enterpriseEvents"
        record={deleting}
        recordLabel={deleting?.title ?? ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
