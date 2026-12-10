import { Plus } from 'lucide-react'
import { formatDate, weekdayNames } from '../../utils/format.js'
import CalendarItemChip from './CalendarItemChip.jsx'
import { t } from '../../i18n/index.js'

const MAX_CHIPS = 3

/**
 * Month table (03 §3.5). Each day has an "add event" date button, up to
 * three item chips, and "+N more" for the rest. On narrow screens the chips
 * are replaced by a count that opens the day list (CSS).
 */
export default function MonthGrid({ weeks, byDay, today, label, onAddOnDate, onOpenItem, onOpenDay }) {
  return (
    <table className="month-grid">
      <caption className="visually-hidden">{label}</caption>
      <thead>
        <tr>
          {weekdayNames().map(({ short, long }) => (
            <th key={long} scope="col">
              <abbr title={long}>{short}</abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0].date}>
            {week.map(({ date, inMonth }) => {
              const placements = byDay.get(date) ?? []
              const isToday = date === today
              const fullDate = formatDate(date)
              const hidden = placements.length - MAX_CHIPS
              return (
                <td
                  key={date}
                  className={['month-day', inMonth ? '' : 'month-day--outside', isToday ? 'month-day--today' : ''].filter(Boolean).join(' ')}
                  aria-current={isToday ? 'date' : undefined}
                >
                  <div className="month-day-header">
                    <button
                      type="button"
                      className="month-day-number"
                      onClick={() => onAddOnDate(date)}
                      aria-label={t(isToday ? 'calendar.grid.addOnToday' : 'calendar.grid.addOn', { date: fullDate })}
                      title={t('calendar.grid.addTitle')}
                    >
                      <span aria-hidden="true">{Number(date.slice(8))}</span>
                      <Plus className="month-day-add" size={12} aria-hidden="true" />
                    </button>
                  </div>
                  {placements.length > 0 && (
                    <>
                      <ul className="month-day-items" aria-label={t('calendar.grid.itemsOn', { date: fullDate })}>
                        {placements.slice(0, MAX_CHIPS).map((placement) => (
                          <li key={placement.item.key}>
                            <CalendarItemChip placement={placement} onOpen={onOpenItem} />
                          </li>
                        ))}
                        {hidden > 0 && (
                          <li>
                            <button type="button" className="month-day-more" onClick={() => onOpenDay(date)} aria-label={t('calendar.grid.showAllOn', { count: placements.length, date: fullDate })}
                            >
                              {t('calendar.grid.more', { count: hidden })}
                            </button>
                          </li>
                        )}
                      </ul>
                      <button
                        type="button"
                        className="month-day-count"
                        onClick={() => onOpenDay(date)}
                        aria-label={t('calendar.grid.showCount', { count: placements.length, date: fullDate })}
                      >
                        {placements.length}
                      </button>
                    </>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
