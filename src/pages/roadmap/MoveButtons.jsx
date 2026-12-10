import { ArrowDown, ArrowUp } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import { useWorkspace } from '../../state/useWorkspace.js'
import { useToast } from '../../state/useToast.js'
import { t } from '../../i18n/index.js'

const buttonId = (record, direction) => `move-${direction}-${record.id}`

/**
 * Up / Down buttons for a milestone or action (V0.3 §3.3, D16).
 * Moving only changes sortOrder (no updatedAt). Focus follows the record;
 * when it reaches the top or bottom, focus moves to the other button.
 */
export default function MoveButtons({ collection, record, isFirst, isLast }) {
  const { moveRecord } = useWorkspace()
  const { showToast } = useToast()

  const move = (direction) => {
    const result = moveRecord(collection, record.id, direction)
    if (!result.ok && result.notFound) showToast({ type: 'error', message: t('roadmap.gone') })
    if (!result.ok) return
    requestAnimationFrame(() => {
      const same = document.getElementById(buttonId(record, direction))
      const other = document.getElementById(buttonId(record, direction === 'up' ? 'down' : 'up'))
      ;(same && !same.disabled ? same : other)?.focus()
    })
  }

  return (
    <div className="move-buttons">
      <Button
        id={buttonId(record, 'up')}
        size="sm"
        variant="ghost"
        icon={ArrowUp}
        disabled={isFirst}
        onClick={() => move('up')}
        aria-label={t('roadmap.moveUp', { title: record.title })}
      />
      <Button
        id={buttonId(record, 'down')}
        size="sm"
        variant="ghost"
        icon={ArrowDown}
        disabled={isLast}
        onClick={() => move('down')}
        aria-label={t('roadmap.moveDown', { title: record.title })}
      />
    </div>
  )
}
