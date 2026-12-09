import { Check, ClipboardList, Flag, X } from 'lucide-react'
import { ENTERPRISE_EVENT_STATUSES, ENTERPRISE_EVENT_TYPES, EVENT_STATUSES, EVENT_TYPES, getLabel } from '../../data/schema.js'
import { formatItemTime, itemStatus } from '../../selectors/calendar.js'

/**
 * How each item kind looks and reads (V0.2 adds enterprise events and
 * registration deadlines). Every chip's accessible name states type, title,
 * time, and status in words; colour is never the only signal.
 */
function describeKind(item) {
  const status = itemStatus(item)
  switch (item.kind) {
    case 'deadline':
      return {
        typeLabel: 'Opportunity deadline',
        className: 'cal-chip--derived',
        prefix: 'Deadline · ',
        icon: Flag,
        muted: item.deadline.isTerminal,
        statusText: item.deadline.isTerminal ? ' (closed)' : '',
      }
    case 'registration':
      return {
        typeLabel: 'Registration deadline',
        className: 'cal-chip--derived cal-chip--registration',
        prefix: 'Registration · ',
        icon: ClipboardList,
        muted: item.registration.isDone,
        statusText: item.registration.isDone ? ` (${getLabel(ENTERPRISE_EVENT_STATUSES, status)})` : '',
      }
    case 'enterprise':
      return {
        typeLabel: `Enterprise event, ${getLabel(ENTERPRISE_EVENT_TYPES, item.enterpriseEvent.type)}`,
        className: 'cal-chip--enterprise',
        prefix: '',
        icon: null,
        muted: status === 'attended' || status === 'cancelled',
        statusText: status !== 'saved' ? ` (${getLabel(ENTERPRISE_EVENT_STATUSES, status)})` : '',
      }
    default:
      return {
        typeLabel: getLabel(EVENT_TYPES, item.event.type),
        className: `cal-chip--${item.event.type}`,
        prefix: '',
        icon: null,
        muted: status !== 'upcoming',
        statusText: status !== 'upcoming' ? ` (${getLabel(EVENT_STATUSES, status)})` : '',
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
  const continued = isStart ? '' : ', continued'

  const className = ['cal-chip', kindClass, muted ? 'cal-chip--muted' : '', cancelled ? 'cal-chip--cancelled' : '', compact ? 'cal-chip--compact' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      className={className}
      onClick={() => onOpen(item)}
      aria-label={`${typeLabel}: ${item.title}, ${time}${statusText}${continued}`}
      title={`${typeLabel}: ${item.title}`}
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
