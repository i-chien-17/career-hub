import { ENTERPRISE_EVENT_STATUSES, getLabel } from '../../data/schema.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Change an enterprise event's status from the list or detail page
 * (V0.2 §3.3: "update registration status in the event details").
 * Saves immediately; the calendar reflects the change at once.
 */
export default function EventStatusSelect({ event }) {
  const { updateRecord } = useWorkspace()
  const { showToast } = useToast()

  const handleChange = (changeEvent) => {
    const status = changeEvent.target.value
    const result = updateRecord('enterpriseEvents', event.id, { status })
    if (result.ok && result.changed) {
      showToast({ message: t('events.markedAs', { status: getLabel(ENTERPRISE_EVENT_STATUSES, status) }) })
    } else if (!result.ok && result.notFound) {
      showToast({ type: 'error', message: t('events.gone') })
    }
    // Write failures already show a toast from the provider; the select keeps the saved value.
  }

  return (
    <select
      className={`select select--sm event-status event-status--${event.status}`}
      value={event.status}
      onChange={handleChange}
      aria-label={t('events.statusFor', { title: event.title })}
    >
      {ENTERPRISE_EVENT_STATUSES.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
