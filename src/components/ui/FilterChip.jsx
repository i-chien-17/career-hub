import { X } from 'lucide-react'

/** Active filter shown as a removable chip, e.g. "Skill: SQL ×". */
export default function FilterChip({ label, onRemove }) {
  return (
    <span className="chip">
      {label}
      <button type="button" className="chip-remove" onClick={onRemove} aria-label={`Remove filter: ${label}`}>
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  )
}
