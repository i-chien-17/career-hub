import { ArrowDown, ArrowUp, Milestone, Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import { addFollowUp, chatFollowUps, moveFollowUp, removeFollowUp, toggleFollowUp } from '../../selectors/coffeeChats.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Follow-ups of a coffee chat (V0.4 FR-CH-04): add, tick off, reorder, and
 * remove, each saved right away. "Add to Roadmap" (FR-CH-12) opens the
 * Roadmap action form through onToRoadmap(item). The older free-text
 * follow-up notes are shown below, unchanged.
 */
export default function FollowUpsSection({ chat, onToRoadmap }) {
  const { updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const items = chatFollowUps(chat)

  const saveList = (followUps, message) => {
    const result = updateRecord('coffeeChats', chat.id, { followUps })
    if (result.ok) {
      if (message) showToast({ message })
      return true
    }
    if (result.notFound) showToast({ type: 'error', message: t('coffeeChats.gone') })
    else if (result.errors?.length) showToast({ type: 'error', message: result.errors[0].message })
    return false
  }

  const move = (item, direction) => {
    const next = moveFollowUp(chat, item.id, direction)
    if (!next || !saveList(next)) return
    requestAnimationFrame(() => {
      const same = document.getElementById(`fu-${direction}-${item.id}`)
      const other = document.getElementById(`fu-${direction === 'up' ? 'down' : 'up'}-${item.id}`)
      ;(same && !same.disabled ? same : other)?.focus()
    })
  }

  const remove = (item) => {
    if (saveList(removeFollowUp(chat, item.id), t('coffeeChats.followUps.removed'))) {
      requestAnimationFrame(() => document.getElementById('chat-follow-ups')?.focus())
    }
  }

  return (
    <section className="card detail-section" aria-labelledby="chat-follow-ups">
      <h2 id="chat-follow-ups" className="section-title" tabIndex={-1}>
        {t('coffeeChats.followUps.title')}
        {items.length > 0 && (
          <span className="section-title-meta">
            {t('coffeeChats.followUps.progress', { done: items.filter((item) => item.done).length, total: items.length })}
          </span>
        )}
      </h2>

      {items.length === 0 ? (
        <p className="text-muted">{t('coffeeChats.followUps.empty')}</p>
      ) : (
        <ol className="follow-up-list">
          {items.map((item, index) => (
            <li key={item.id} className="follow-up-item">
              <div className="move-buttons">
                <Button
                  id={`fu-up-${item.id}`}
                  size="sm"
                  variant="ghost"
                  icon={ArrowUp}
                  disabled={index === 0}
                  onClick={() => move(item, 'up')}
                  aria-label={t('coffeeChats.followUps.moveUp', { text: item.text })}
                />
                <Button
                  id={`fu-down-${item.id}`}
                  size="sm"
                  variant="ghost"
                  icon={ArrowDown}
                  disabled={index === items.length - 1}
                  onClick={() => move(item, 'down')}
                  aria-label={t('coffeeChats.followUps.moveDown', { text: item.text })}
                />
              </div>
              <label className={`follow-up-check${item.done ? ' follow-up-check--done' : ''}`}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => saveList(toggleFollowUp(chat, item.id))}
                  aria-label={t('coffeeChats.followUps.done', { text: item.text })}
                />
                <span>{item.text}</span>
              </label>
              <div className="follow-up-actions">
                <Button size="sm" variant="ghost" icon={Milestone} onClick={() => onToRoadmap(item)} aria-label={t('coffeeChats.followUps.toRoadmapAria', { text: item.text })}>
                  {t('coffeeChats.followUps.toRoadmap')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost-danger"
                  icon={X}
                  onClick={() => remove(item)}
                  aria-label={t('coffeeChats.followUps.removeAria', { text: item.text })}
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      <NewFollowUpForm onAdd={(text) => saveList(addFollowUp(chat, text), t('coffeeChats.followUps.added'))} />

      {chat.followUpActions && (
        <div className="follow-up-notes">
          <h3 className="subsection-title">{t('coffeeChats.followUps.oldNotes')}</h3>
          <p className="detail-text">{chat.followUpActions}</p>
        </div>
      )}
    </section>
  )
}

function NewFollowUpForm({ onAdd }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const inputId = useId()

  const submit = (event) => {
    event.preventDefault()
    if (!text.trim()) {
      setError(t('coffeeChats.followUps.required'))
      document.getElementById(inputId)?.focus()
      return
    }
    if (onAdd(text)) {
      setText('')
      setError('')
    }
  }

  return (
    <form className="own-question-form" noValidate onSubmit={submit}>
      <FormField label={t('coffeeChats.followUps.newLabel')} error={error}>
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
        {t('coffeeChats.followUps.add')}
      </Button>
    </form>
  )
}
