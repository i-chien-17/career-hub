/**
 * Soft-background badge with a readable text label (never color alone).
 * Domain-agnostic: callers map statuses to a tone (mapping lives with the data schema, P3).
 *
 * tone: neutral | primary | info | success | warning | danger | muted
 */
export default function StatusBadge({ label, tone = 'neutral', className = '' }) {
  return (
    <span className={`badge badge--${tone} ${className}`.trim()}>
      <span className="badge-dot" aria-hidden="true" />
      {label}
    </span>
  )
}
