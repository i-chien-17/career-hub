import { Inbox } from 'lucide-react'

/**
 * Helpful no-data / no-results state with an optional action (03_UI_Spec §2.3).
 */
export default function EmptyState({ icon: Icon = Inbox, title, description, action, compact = false }) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      <Icon className="empty-state-icon" size={compact ? 24 : 32} aria-hidden="true" />
      <p className="empty-state-title">{title}</p>
      {description && <p className="empty-state-description">{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  )
}
