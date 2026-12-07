/**
 * Label / value pairs for detail views. Empty values show "—".
 * items: [{ label, value, wide? }]  — `wide` spans the full row (long text).
 */
export default function DetailList({ items }) {
  return (
    <dl className="detail-list">
      {items.map(({ label, value, wide }) => (
        <div key={label} className={`detail-item${wide ? ' detail-item--wide' : ''}`}>
          <dt>{label}</dt>
          <dd className={wide ? 'detail-text' : undefined}>{isEmpty(value) ? <span className="text-muted">—</span> : value}</dd>
        </div>
      ))}
    </dl>
  )
}

function isEmpty(value) {
  return value === null || value === undefined || value === '' || value === false || (Array.isArray(value) && value.length === 0)
}
