import { ArrowRight } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router-dom'
import { t } from '../../i18n/index.js'

/**
 * Dashboard list card: title, optional "View all" link, rows or an empty state.
 * rows: [{ key, to, primary, secondary?, aside? }] — every row is a link.
 * footer: optional note below the rows (shown with rows only).
 */
export default function DashboardList({ title, viewAllTo, viewAllLabel = t('dashboard.viewAll'), rows, empty, tone, headerExtra, footer }) {
  const titleId = useId()
  return (
    <section className={`card dashboard-list${tone ? ` dashboard-list--${tone}` : ''}`} aria-labelledby={titleId}>
      <div className="dashboard-list-header">
        <h2 id={titleId} className="section-title">
          {title}
          {headerExtra}
        </h2>
        {viewAllTo && (
          <Link className="dashboard-view-all" to={viewAllTo}>
            {viewAllLabel}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
      {rows.length ? (
        <ul className="dashboard-rows">
          {rows.map((row) => (
            <li key={row.key}>
              <Link className="dashboard-row" to={row.to}>
                <span className="dashboard-row-main">
                  <span className="dashboard-row-primary">{row.primary}</span>
                  {row.secondary && <span className="dashboard-row-secondary">{row.secondary}</span>}
                </span>
                {row.aside && <span className="dashboard-row-aside">{row.aside}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        empty
      )}
      {rows.length > 0 && footer && <div className="dashboard-list-footer">{footer}</div>}
    </section>
  )
}
