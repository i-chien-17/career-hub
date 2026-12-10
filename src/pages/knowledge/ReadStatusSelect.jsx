import { READ_STATUSES, getLabel } from '../../data/schema.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Change reading status directly from the list or detail page (03 §3.3).
 * Saves immediately; the colored dot mirrors the status badge tones.
 */
export default function ReadStatusSelect({ item }) {
  const { updateRecord } = useWorkspace()
  const { showToast } = useToast()

  const handleChange = (event) => {
    const readStatus = event.target.value
    const result = updateRecord('knowledgeItems', item.id, { ...item, readStatus })
    if (result.ok && result.changed) {
      showToast({ message: t('knowledge.markedAs', { status: getLabel(READ_STATUSES, readStatus) }) })
    } else if (!result.ok && result.notFound) {
      showToast({ type: 'error', message: t('knowledge.gone') })
    }
    // Write failures already show a toast from the provider; the select keeps the saved value.
  }

  return (
    <select
      className={`select select--sm read-status read-status--${item.readStatus}`}
      value={item.readStatus}
      onChange={handleChange}
      aria-label={t('knowledge.readStatusFor', { title: item.title })}
    >
      {READ_STATUSES.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
