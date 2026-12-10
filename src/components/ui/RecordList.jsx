import { t } from '../../i18n/index.js'
/**
 * Reusable data list: a table on desktop, compact cards on narrow screens
 * (03_UI_Spec §1.3). Cards are produced by CSS using each cell's data-label.
 *
 * columns: [{
 *   key: string,
 *   header: string,
 *   render?: (row) => ReactNode,   // default: row[key], or "—" when empty
 *   primary?: boolean,             // shown as the card title on mobile
 *   actions?: boolean,             // right-aligned; header visually hidden
 *   className?: string,
 * }]
 */
export default function RecordList({ columns, rows, getRowKey = (row) => row.id, caption, emptyState }) {
  if (!rows.length) return emptyState ?? null

  return (
    <div className="record-list">
      <table className="record-table">
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={cellClass(column)}>
                {column.actions ? <span className="visually-hidden">{column.header}</span> : column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => (
                <td key={column.key} data-label={column.header} className={cellClass(column)}>
                  {renderCell(column, row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function cellClass(column) {
  return [
    column.primary ? 'cell--primary' : '',
    column.actions ? 'cell--actions' : '',
    column.className ?? '',
  ]
    .filter(Boolean)
    .join(' ') || undefined
}

function renderCell(column, row) {
  if (column.render) return column.render(row)
  const value = row[column.key]
  return value === null || value === undefined || value === '' ? (
    <span className="text-muted" aria-label={t('common.none')}>
      —
    </span>
  ) : (
    value
  )
}
