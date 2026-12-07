import { Link } from 'react-router-dom'

/**
 * Dashboard metric. When `to` is given, the whole card is a link (03_UI_Spec §3.1).
 * tone: default | accent | danger (adds a colored top border).
 */
export default function StatCard({ label, value, icon: Icon, hint, to, tone = 'default' }) {
  const content = (
    <>
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        {Icon && <Icon className="stat-card-icon" size={18} aria-hidden="true" />}
      </div>
      <p className="stat-card-value">{value}</p>
      {hint && <p className="stat-card-hint">{hint}</p>}
    </>
  )

  const className = `stat-card stat-card--${tone}`
  return to ? (
    <Link to={to} className={`${className} stat-card--link`}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  )
}
