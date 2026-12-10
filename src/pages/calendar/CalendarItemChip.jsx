import { Check, ClipboardList, Coffee, Flag, X } from 'lucide-react'
import { COFFEE_CHAT_STATUSES, ENTERPRISE_EVENT_STATUSES, ENTERPRISE_EVENT_TYPES, EVENT_STATUSES, EVENT_TYPES, getLabel } from '../../data/schema.js'
import { formatItemTime, itemStatus } from '../../selectors/calendar.js'
import { t } from '../../i18n/index.js'

/**
 * How each item kind looks and reads (V0.2 adds enterprise events and
 * registration deadlines). Every chip's accessible name states type, title,
 * time, and status in words; colour is never the only signal.
 */
const suffix = (status) => t('calendar.chip.statusSuffix', { status })

function describeKind(item) {
  const status = itemStatus(item)
  switch (item.kind) {
    case 'deadline':
      return {
        typeLabel: t('calendar.chip.deadlineType'),
        className: 'cal-chip--derived',
        prefix: t('calendar.chip.deadlinePrefix'),
        icon: Flag,
        muted: item.deadline.isTerminal,
        statusText: item.deadline.isTerminal ? t('calendar.chip.closed') : '',
      }
    case 'registration':
      return {
        typeLabel: t('calendar.chip.registrationType'),
        className: 'cal-chip--derived cal-chip--registration',
        prefix: t('calendar.chip.registrationPrefix'),
        icon: ClipboardList,
        muted: item.registration.isDone,
        statusText: item.registration.isDone ? suffix(getLabel(ENTERPRISE_EVENT_STATUSES, status)) : '',
      }
    case 'coffeeChat':
      return {
        typeLabel: t('calendar.chip.coffeeChatType'),
        className: 'cal-chip--coffee',
        prefix: '',
        icon: Coffee,
        muted: status !== 'planned',
        statusText: status !== 'planned' ? suffix(getLabel(COFFEE_CHAT_STATUSES, status)) : '',
      }
    case 'enterprise':
      return {
        typeLabel: t('calendar.chip.enterpriseType', { type: getLabel(ENTERPRISE_EVENT_TYPES, item.enterpriseEvent.type) }),
        className: 'cal-chip--enterprise',
        prefix: '',
        icon: null,
        muted: status === 'attended' || status === 'cancelled',
        statusText: status !== 'saved' ? suffix(getLabel(ENTERPRISE_EVENT_STATUSES, status)) : '',
      }
    default:
      return {
        typeLabel: getLabel(EVENT_TYPES, item.event.type),
        className: `cal-chip--${item.event.type}`,
        prefix: '',
        icon: null,
        muted: status !== 'upcoming',
        statusText: status !== 'upcoming' ? suffix(getLabel(EVENT_STATUSES, status)) : '',
      }
  }
}

/**
 * One calendar item as a button. Calendar events open their detail view;
 * derived and enterprise items open their source record.
 */
export default function CalendarItemChip({ placement, onOpen, compact = false }) {
  const { item, isStart = true } = placement
  const status = itemStatus(item)
  const { typeLabel, className: kindClass, prefix, icon: KindIcon, muted, statusText } = describeKind(item)
  const derived = item.kind === 'deadline' || item.kind === 'registration'
  const done = !derived && (status === 'completed' || status === 'attended')
  const cancelled = !derived && status === 'cancelled'
  const time = formatItemTime(item)
  const continued = isStart ? '' : t('calendar.chip.continued')

  const className = ['cal-chip', kindClass, muted ? 'cal-chip--muted' : '', cancelled ? 'cal-chip--cancelled' : '', compact ? 'cal-chip--compact' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      className={className}
      onClick={() => onOpen(item)}
      aria-label={t('calendar.chip.aria', { type: typeLabel, title: item.title, time, status: statusText, continued })}
      title={t('calendar.chip.title', { type: typeLabel, title: item.title })}
    >
      {KindIcon && <KindIcon size={12} aria-hidden="true" />}
      {done && <Check size={12} aria-hidden="true" />}
      {cancelled && <X size={12} aria-hidden="true" />}
      {!item.allDay && isStart && item.startTime && <span className="cal-chip-time">{item.startTime}</span>}
      <span className="cal-chip-title">
        {prefix}
        {item.title}
      </span>
    </button>
  )
}
