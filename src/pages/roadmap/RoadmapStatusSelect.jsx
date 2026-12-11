import { getLabel } from '../../data/schema.js'
import { statusOptionsFor } from '../../selectors/roadmap.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Inline status for a goal, milestone, or action (V0.3 §3.3). Saves at once.
 * Statuses are only ever set here or in the forms: completing every action
 * never completes the milestone automatically. Only actions offer Blocked (V0.4).
 */
export default function RoadmapStatusSelect({ collection, record }) {
  const { updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const options = statusOptionsFor(collection)

  const handleChange = (event) => {
    const status = event.target.value
    const result = updateRecord(collection, record.id, { status })
    if (result.ok && result.changed) {
      showToast({ message: t('roadmap.markedAs', { status: getLabel(options, status) }) })
    } else if (!result.ok && result.notFound) {
      showToast({ type: 'error', message: t('roadmap.gone') })
    }
    // Write failures already show a toast from the provider.
  }

  return (
    <select
      className={`select select--sm roadmap-status roadmap-status--${record.status}`}
      value={record.status}
      onChange={handleChange}
      aria-label={t('roadmap.statusFor', { title: record.title })}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
