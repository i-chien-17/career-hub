import { COFFEE_CHAT_STATUSES, getLabel } from '../../data/schema.js'
import { chatTitle } from '../../selectors/coffeeChats.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/** Change a coffee chat's status from the list or details (saves at once). */
export default function ChatStatusSelect({ chat }) {
  const { updateRecord } = useWorkspace()
  const { showToast } = useToast()

  const handleChange = (event) => {
    const status = event.target.value
    const result = updateRecord('coffeeChats', chat.id, { status })
    if (result.ok && result.changed) {
      showToast({ message: t('coffeeChats.markedAs', { status: getLabel(COFFEE_CHAT_STATUSES, status) }) })
    } else if (!result.ok && result.notFound) {
      showToast({ type: 'error', message: t('coffeeChats.gone') })
    }
  }

  return (
    <select
      className={`select select--sm chat-status chat-status--${chat.status}`}
      value={chat.status}
      onChange={handleChange}
      aria-label={t('coffeeChats.statusFor', { title: chatTitle(chat) })}
    >
      {COFFEE_CHAT_STATUSES.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
