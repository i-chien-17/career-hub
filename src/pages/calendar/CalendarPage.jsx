import { CheckCircle2, ChevronLeft, ChevronRight, Download, Plus, RotateCcw, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import Modal from '../../components/ui/Modal.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import RecordViewModal from '../../components/workspace/RecordViewModal.jsx'
import { EVENT_STATUSES, EVENT_TYPES, STATUS_TONES, getLabel } from '../../data/schema.js'
import { useRecordDialogs } from '../../hooks/useRecordDialogs.js'
import {
  buildAgenda,
  buildMonthGrid,
  buildWorkspaceCalendarItems,
  formatItemTime,
  formatMonthLabel,
  formatMonthParam,
  isHiddenOnGrid,
  monthOf,
  parseMonth,
  placeItemsByDay,
  shiftMonth,
} from '../../selectors/calendar.js'
import { opportunityLabel } from '../../selectors/opportunities.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { formatDate, formatTimestamp } from '../../utils/format.js'
import AgendaPanel from './AgendaPanel.jsx'
import CalendarItemChip from './CalendarItemChip.jsx'
import EventFormModal from './EventFormModal.jsx'
import ExportCalendarModal from './ExportCalendarModal.jsx'
import MonthGrid from './MonthGrid.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'
import { t } from '../../i18n/index.js'

/**
 * Career Calendar (03 §3.5). URL: ?month=YYYY-MM (default: this month),
 * ?event=<id> opens an event (Opportunity details link here).
 */
export default function CalendarPage() {
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formDefaults, setFormDefaults] = useState(null)
  const [dayOpen, setDayOpen] = useState(null)
  const [includeCancelled, setIncludeCancelled] = useState(false)
  const [exporting, setExporting] = useState(false)

  const setParam = (changes) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }

  const dialogs = useRecordDialogs('calendarEvents', {
    view: { id: searchParams.get('event'), setId: (id) => setParam({ event: id }) },
  })

  const today = getLocalToday()
  const month = parseMonth(searchParams.get('month')) ?? monthOf(today)
  const isCurrentMonth = formatMonthParam(month) === today.slice(0, 7)
  const weeks = buildMonthGrid(month)
  const rangeStart = weeks[0][0].date
  const rangeEnd = weeks.at(-1).at(-1).date

  // Enterprise events, registration deadlines, and coffee chats are projected read-only (V0.2 §3.3, D9; V0.3 §3.4 E).
  const items = buildWorkspaceCalendarItems(workspace)
  const byDay = placeItemsByDay(
    items.filter((item) => !isHiddenOnGrid(item)),
    rangeStart,
    rangeEnd,
  )
  const agenda = buildAgenda(items, today, { includeCancelled })
  const monthLabel = formatMonthLabel(month)

  const goToMonth = (target) => setParam({ month: formatMonthParam(target) === today.slice(0, 7) ? '' : formatMonthParam(target) })

  const openItem = (item) => {
    setDayOpen(null)
    if (item.kind === 'deadline') navigate(`/opportunities/${item.deadline.opportunityId}`)
    else if (item.kind === 'enterprise') navigate(`/events/${item.enterpriseEvent.id}`)
    else if (item.kind === 'registration') navigate(`/events/${item.registration.eventId}`)
    else if (item.kind === 'coffeeChat') navigate(`/coffee-chats/${item.coffeeChat.chatId}`)
    else dialogs.openView(item.event)
  }

  const openCreate = (defaults = null) => {
    setDayOpen(null)
    setFormDefaults(defaults)
    dialogs.openCreate()
  }

  const setStatus = (event, status) => {
    const result = updateRecord('calendarEvents', event.id, { status })
    if (result.ok) showToast({ message: t('calendar.markedAs', { status: getLabel(EVENT_STATUSES, status) }) })
    else if (result.notFound) showToast({ type: 'error', message: t('calendar.gone') })
  }

  const viewing = dialogs.viewing
  const viewingOpportunity = viewing && workspace.opportunities.find((o) => o.id === viewing.relatedOpportunityId)
  const dayPlacements = dayOpen ? (byDay.get(dayOpen) ?? []) : []

  return (
    <>
      <PageHeader
        title={t('calendar.title')}
        description={t('calendar.description')}
        actions={
          <>
            <Button icon={Download} onClick={() => setExporting(true)}>
              {t('calendar.exportIcs')}
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => openCreate()}>
              {t('calendar.addEvent')}
            </Button>
          </>
        }
      />

      <TipBanner id={TIP_IDS.calendar} title={t('calendar.tipTitle')} learnMoreTo="/help#calendar-and-events">
        {t('calendar.tipBody')}
      </TipBanner>

      <div className="calendar-layout">
        <section className="card calendar-month" aria-labelledby="calendar-month-label">
          <div className="calendar-toolbar">
            <div className="calendar-nav">
              <Button size="sm" variant="ghost" icon={ChevronLeft} onClick={() => goToMonth(shiftMonth(month, -1))} aria-label={t('calendar.previousMonth')} />
              <Button size="sm" onClick={() => goToMonth(monthOf(today))} disabled={isCurrentMonth}>
                {t('calendar.today')}
              </Button>
              <Button size="sm" variant="ghost" icon={ChevronRight} onClick={() => goToMonth(shiftMonth(month, 1))} aria-label={t('calendar.nextMonth')} />
            </div>
            <h2 id="calendar-month-label" className="calendar-month-label" aria-live="polite">
              {monthLabel}
            </h2>
            <ul className="calendar-legend" aria-label={t('calendar.legendLabel')}>
              <li>
                <span className="cal-chip cal-chip--derived cal-chip--legend" aria-hidden="true">
                  {t('calendar.legend.deadline')}
                </span>
                <span className="text-muted">{t('calendar.legend.deadlineFrom')}</span>
              </li>
              <li>
                <span className="cal-chip cal-chip--enterprise cal-chip--legend" aria-hidden="true">
                  {t('calendar.legend.event')}
                </span>
                <span className="text-muted">{t('calendar.legend.eventFrom')}</span>
              </li>
              <li>
                <span className="cal-chip cal-chip--derived cal-chip--registration cal-chip--legend" aria-hidden="true">
                  {t('calendar.legend.registration')}
                </span>
                <span className="text-muted">{t('calendar.legend.registrationFrom')}</span>
              </li>
              <li>
                <span className="cal-chip cal-chip--coffee cal-chip--legend" aria-hidden="true">
                  {t('calendar.legend.coffeeChat')}
                </span>
                <span className="text-muted">{t('calendar.legend.coffeeChatFrom')}</span>
              </li>
            </ul>
          </div>

          <MonthGrid
            weeks={weeks}
            byDay={byDay}
            today={today}
            label={monthLabel}
            onAddOnDate={(date) => openCreate({ startDate: date })}
            onOpenItem={openItem}
            onOpenDay={setDayOpen}
          />
        </section>

        <AgendaPanel
          items={agenda}
          today={today}
          includeCancelled={includeCancelled}
          onToggleCancelled={setIncludeCancelled}
          onOpenItem={openItem}
        />
      </div>

      <Modal
        open={Boolean(dayOpen)}
        onClose={() => setDayOpen(null)}
        title={dayOpen ? formatDate(dayOpen) : ''}
        size="sm"
        footer={
          <Button variant="primary" icon={Plus} onClick={() => openCreate({ startDate: dayOpen })}>
            {t('calendar.addOnThisDay')}
          </Button>
        }
      >
        {dayPlacements.length ? (
          <ul className="day-list">
            {dayPlacements.map((placement) => (
              <li key={placement.item.key}>
                <CalendarItemChip placement={placement} onOpen={openItem} />
                <span className="text-muted day-list-time">{formatItemTime(placement.item)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">{t('calendar.nothingOnDay')}</p>
        )}
      </Modal>

      <RecordViewModal
        record={viewing}
        title={viewing?.title}
        description={viewing ? describeWhen(viewing) : undefined}
        onClose={dialogs.closeView}
        onEdit={dialogs.openEdit}
        onDelete={dialogs.openDelete}
        extraActions={
          viewing &&
          (viewing.status === 'upcoming' ? (
            <>
              <Button icon={XCircle} onClick={() => setStatus(viewing, 'cancelled')}>
                {t('calendar.cancelEvent')}
              </Button>
              <Button icon={CheckCircle2} onClick={() => setStatus(viewing, 'completed')}>
                {t('calendar.markCompleted')}
              </Button>
            </>
          ) : (
            <Button icon={RotateCcw} onClick={() => setStatus(viewing, 'upcoming')}>
              {t('calendar.markUpcoming')}
            </Button>
          ))
        }
      >
        {viewing && (
          <DetailList
            items={[
              { label: t('fields.common.type'), value: getLabel(EVENT_TYPES, viewing.type) },
              {
                label: t('fields.common.status'),
                value: <StatusBadge label={getLabel(EVENT_STATUSES, viewing.status)} tone={STATUS_TONES.event[viewing.status]} />,
              },
              { label: t('fields.common.location'), value: viewing.location },
              { label: t('fields.common.sourceUrl'), value: viewing.sourceUrl && <ExternalLink href={viewing.sourceUrl} /> },
              {
                label: t('fields.common.relatedOpportunityId'),
                value: viewingOpportunity && <Link to={`/opportunities/${viewingOpportunity.id}`}>{opportunityLabel(viewingOpportunity)}</Link>,
                wide: true,
              },
              { label: t('fields.common.description'), value: viewing.description, wide: true },
              { label: t('listPage.columns.lastUpdated'), value: formatTimestamp(viewing.updatedAt) },
            ]}
          />
        )}
      </RecordViewModal>

      {dialogs.formOpen && (
        <EventFormModal
          record={dialogs.formRecord}
          defaults={dialogs.formRecord ? undefined : (formDefaults ?? undefined)}
          onClose={dialogs.closeForm}
        />
      )}

      {exporting && <ExportCalendarModal onClose={() => setExporting(false)} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="calendarEvents"
        record={dialogs.deleting}
        recordLabel={dialogs.deleting?.title}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </>
  )
}

/** "Dec 10, 2026 · 14:00–15:00" or "Dec 30, 2026 – Jan 2, 2027 · All day". */
function describeWhen(event) {
  const multiDay = event.endDate && event.endDate !== event.startDate
  const dates = multiDay
    ? t('calendar.dateRange', { start: formatDate(event.startDate), end: formatDate(event.endDate) })
    : formatDate(event.startDate)
  return t('calendar.when', { dates, time: formatItemTime(event) })
}
