import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { appendItem, moveItem, removeItem, sortedItems, updateItem } from '../../selectors/orderedItems.js'
import { t } from '../../i18n/index.js'
import Button from '../ui/Button.jsx'
import FormField from '../ui/FormField.jsx'

/**
 * Editable checklist ({ id, text, done, sortOrder }): add, tick off, reorder,
 * and remove, each saved right away through onSave(list, message) → boolean.
 * Used for coffee chat follow-ups and interview preparation checklists (V0.4).
 *
 * labels: an i18n prefix with empty, newLabel, add, required, added, removed,
 *   done, moveUp, moveDown, removeAria ({text}).
 * itemActions(item): optional extra buttons for one item.
 * focusId: element to focus after an item is removed (the section heading).
 */
export default function ChecklistEditor({ items, onSave, labels, itemActions, focusId, idPrefix }) {
  const list = sortedItems(items)
  const key = (name) => `${labels}.${name}`

  const move = (item, direction) => {
    const next = moveItem(list, item.id, direction)
    if (!next || !onSave(next)) return
    requestAnimationFrame(() => {
      const same = document.getElementById(`${idPrefix}-${direction}-${item.id}`)
      const other = document.getElementById(`${idPrefix}-${direction === 'up' ? 'down' : 'up'}-${item.id}`)
      ;(same && !same.disabled ? same : other)?.focus()
    })
  }

  const remove = (item) => {
    if (onSave(removeItem(list, item.id), t(key('removed')))) {
      requestAnimationFrame(() => document.getElementById(focusId)?.focus())
    }
  }

  return (
    <>
      {list.length === 0 ? (
        <p className="text-muted">{t(key('empty'))}</p>
      ) : (
        <ol className="checklist-list">
          {list.map((item, index) => (
            <li key={item.id} className="checklist-item">
              <div className="move-buttons">
                <Button
                  id={`${idPrefix}-up-${item.id}`}
                  size="sm"
                  variant="ghost"
                  icon={ArrowUp}
                  disabled={index === 0}
                  onClick={() => move(item, 'up')}
                  aria-label={t(key('moveUp'), { text: item.text })}
                />
                <Button
                  id={`${idPrefix}-down-${item.id}`}
                  size="sm"
                  variant="ghost"
                  icon={ArrowDown}
                  disabled={index === list.length - 1}
                  onClick={() => move(item, 'down')}
                  aria-label={t(key('moveDown'), { text: item.text })}
                />
              </div>
              <label className={`checklist-check${item.done ? ' checklist-check--done' : ''}`}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => onSave(updateItem(list, item.id, { done: !item.done }))}
                  aria-label={t(key('done'), { text: item.text })}
                />
                <span>{item.text}</span>
              </label>
              <div className="checklist-actions">
                {itemActions?.(item)}
                <Button size="sm" variant="ghost-danger" icon={X} onClick={() => remove(item)} aria-label={t(key('removeAria'), { text: item.text })} />
              </div>
            </li>
          ))}
        </ol>
      )}

      <NewItemForm
        labels={labels}
        onAdd={(text) => onSave(appendItem(list, { text: text.trim(), done: false }), t(key('added')))}
      />
    </>
  )
}

function NewItemForm({ labels, onAdd }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const inputId = useId()

  const submit = (event) => {
    event.preventDefault()
    if (!text.trim()) {
      setError(t(`${labels}.required`))
      document.getElementById(inputId)?.focus()
      return
    }
    if (onAdd(text)) {
      setText('')
      setError('')
    }
  }

  return (
    <form className="own-question-form checklist-add" noValidate onSubmit={submit}>
      <FormField label={t(`${labels}.newLabel`)} error={error}>
        <input
          id={inputId}
          className="input"
          autoComplete="off"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setError('')
          }}
        />
      </FormField>
      <Button type="submit" icon={Plus}>
        {t(`${labels}.add`)}
      </Button>
    </form>
  )
}
