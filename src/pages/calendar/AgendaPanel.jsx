import { CalendarCheck } from 'lucide-react'
import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatShortDate } from '../../utils/format.js'
import CalendarItemChip from './CalendarItemChip.jsx'
import { t } from '../../i18n/index.js'

const INITIAL_COUNT = 10

/**
 * Upcoming agenda (03 §3.5): items from today onward, grouped by date.
 * Cancelled events are hidden unless "Show cancelled" is on.
 */
export default function AgendaPanel({ items, today, includeCancelled, onToggleCancelled, onOpenItem }) {
  const [showAll, setShowAll] = useState(false)
  const headingId = useId()
  const visible = showAll ? items : items.slice(0, INITIAL_COUNT)

  const groups = []
  for (const item of visible) {
    // Ongoing multi-day items are listed under today.
    const day = item.startDate < today ? today : item.startDate
    const last = groups.at(-1)
    if (last && last.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }

  return (
    <section className="card agenda" aria-labelledby={headingId}>
      <div className="agenda-header">
        <h2 id={headingId} className="section-title">
          {t('calendar.agenda.title')}
        </h2>
        <label className="checkbox checkbox--sm">
          <input type="checkbox" checked={includeCancelled} onChange={(event) => onToggleCancelled(event.target.checked)} />
          <span>{t('calendar.agenda.showCancelled')}</span>
        </label>
      </div>

      {groups.length === 0 ? (
        <EmptyState compact icon={CalendarCheck} 
          title={t('calendar.agenda.emptyTitle')}
          description={t('calendar.agenda.emptyText')}
        />
      ) : (
        <ol className="agenda-groups">
          {groups.map((group) => (
            <li key={group.day} className="agenda-group">
              <p className="agenda-date">
                {group.day === today ? t('calendar.today') : formatShortDate(group.day)}
                {group.day === today && <span className="text-muted"> · {formatShortDate(today)}</span>}
              </p>
              <ul className="agenda-items">
                {group.items.map((item) => (
                  <li key={item.key}>
                    <CalendarItemChip placement={{ item, isStart: item.startDate >= today }} onOpen={onOpenItem} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}

      {items.length > INITIAL_COUNT && (
        <Button size="sm" variant="ghost" onClick={() => setShowAll((value) => !value)}>
          {showAll ? t('calendar.agenda.showFewer') : t('calendar.agenda.showAll', { count: items.length })}
        </Button>
      )}
    </section>
  )
}
