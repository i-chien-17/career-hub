import { Eye, Pencil, Trash2 } from 'lucide-react'
import Button from './Button.jsx'
import { t } from '../../i18n/index.js'

/**
 * Consistent View / Edit / Delete row actions (03_UI_Spec §2.3).
 * Only the actions with a handler are shown. `recordLabel` makes the
 * accessible names specific, e.g. "Edit Company A · Data Intern".
 */
export default function RowActions({ recordLabel, onView, onEdit, onDelete }) {
  return (
    <div className="row-actions">
      {onView && <Button size="sm" variant="ghost" icon={Eye} onClick={onView} aria-label={t('common.viewRecord', { name: recordLabel })} />}
      {onEdit && <Button size="sm" variant="ghost" icon={Pencil} onClick={onEdit} aria-label={t('common.editRecord', { name: recordLabel })} />}
      {onDelete && (
        <Button
          size="sm"
          variant="ghost-danger"
          icon={Trash2}
          onClick={onDelete}
          aria-label={t('common.deleteRecord', { name: recordLabel })}
        />
      )}
    </div>
  )
}
