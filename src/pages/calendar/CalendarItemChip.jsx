import { Check, Flag, X } from 'lucide-react'
import { EVENT_STATUSES, EVENT_TYPES, getLabel } from '../../data/schema.js'
import { formatItemTime } from '../../selectors/calendar.js'

/**
 * One calendar item as a button. Events open their detail view; derived
 * opportunity deadlines are outlined with a flag and open the opportunity.
 * The accessible name always states type, title, time, and status in words.
 */
export default function CalendarItemChip({ placement, onOpen, compact = false }) {
  const { item, isStart = true } = placement
  const isDeadline = item.kind === 'deadline'
  const status = isDeadline ? null : item.event.status
  const muted = isDeadline ? item.deadline.isTerminal : status !== 'upcoming'

  const typeLabel = isDeadline ? 'Opportunity deadline' : getLabel(EVENT_TYPES, item.event.type)
  const time = formatItemTime(item)
  const statusText = isDeadline
    ? item.deadline.isTerminal
      ? ' (closed)'
      : ''
    : status !== 'upcoming'
      ? ` (${getLabel(EVENT_STATUSES, status)})`
      : ''
  const continued = isStart ? '' : ', continued'

  const className = [
    'cal-chip',
    isDeadline ? 'cal-chip--derived' : `cal-chip--${item.event.type}`,
    muted ? 'cal-chip--muted' : '',
    status === 'cancelled' ? 'cal-chip--cancelled' : '',
    compact ? 'cal-chip--compact' : '',
  ]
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
      {isDeadline && <Flag size={12} aria-hidden="true" />}
      {status === 'completed' && <Check size={12} aria-hidden="true" />}
      {status === 'cancelled' && <X size={12} aria-hidden="true" />}
      {!item.allDay && isStart && item.startTime && <span className="cal-chip-time">{item.startTime}</span>}
      <span className="cal-chip-title">
        {isDeadline ? 'Deadline · ' : ''}
        {item.title}
      </span>
    </button>
  )
}
