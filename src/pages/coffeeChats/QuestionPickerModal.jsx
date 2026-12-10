import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import Modal from '../../components/ui/Modal.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import { QUESTION_TOPICS, getLabel } from '../../data/schema.js'
import { BANK_VIEWS, filterBankQuestions, groupByTopic, isInChat, listBankQuestions, toSelectedEntry } from '../../selectors/coffeeChats.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Choose bank questions for a chat (V0.3 §3.4 A/C). Selected questions are
 * added as snapshots after the chat's current ones. Render only while open.
 * onAdd(entries) returns true when saved.
 */
export default function QuestionPickerModal({ chat, onAdd, onClose }) {
  const { workspace } = useWorkspace()
  const formId = useId()
  const [query, setQuery] = useState({ q: '', topic: '', show: 'all' })
  const [selected, setSelected] = useState(() => new Set())
  const [error, setError] = useState('')

  const all = listBankQuestions(workspace)
  const groups = groupByTopic(filterBankQuestions(all, query))
  const viewOptions = BANK_VIEWS.filter((view) => view !== 'all').map((view) => ({ value: view, label: t(`coffeeChats.bank.views.${view}`) }))

  const toggle = (id) => {
    setError('')
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const submit = (event) => {
    event.preventDefault()
    if (selected.size === 0) {
      setError(t('coffeeChats.picker.selectAtLeastOne'))
      return
    }
    // Keep bank order, not click order.
    const entries = all.filter((item) => selected.has(item.id)).map((item) => toSelectedEntry(item))
    if (onAdd(entries)) onClose()
  }

  return (
    <Modal
      open
      size="lg"
      title={t('coffeeChats.picker.title')}
      description={t('coffeeChats.picker.description')}
      onClose={onClose}
      closeOnBackdrop={selected.size === 0}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" form={formId}>
            {t('coffeeChats.picker.submit', { count: selected.size })}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="question-picker">
        <div className="toolbar">
          <SearchInput
            label={t('coffeeChats.bank.searchLabel')}
            placeholder={t('coffeeChats.bank.searchPlaceholder')}
            value={query.q}
            onChange={(q) => setQuery((current) => ({ ...current, q }))}
          />
          <FilterSelect
            label={t('fields.coffeeChatQuestions.topic')}
            allLabel={t('coffeeChats.bank.allTopics')}
            options={QUESTION_TOPICS}
            value={query.topic}
            onChange={(topic) => setQuery((current) => ({ ...current, topic }))}
          />
          <FilterSelect
            label={t('coffeeChats.bank.showLabel')}
            allLabel={t('coffeeChats.bank.views.all')}
            options={viewOptions}
            value={query.show === 'all' ? '' : query.show}
            onChange={(show) => setQuery((current) => ({ ...current, show: show || 'all' }))}
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {groups.length === 0 ? (
          <p className="text-muted">{t('coffeeChats.picker.none')}</p>
        ) : (
          <fieldset className="picker-list">
            <legend className="visually-hidden">{t('coffeeChats.picker.listLabel')}</legend>
            {groups.map((group) => (
              <div key={group.topic} className="picker-group">
                <p className="picker-group-title">{getLabel(QUESTION_TOPICS, group.topic)}</p>
                {group.items.map((item) => {
                  const added = isInChat(chat, item)
                  return (
                    <label key={item.id} className={`picker-option${added ? ' picker-option--added' : ''}`}>
                      <input
                        type="checkbox"
                        checked={added || selected.has(item.id)}
                        disabled={added}
                        onChange={() => toggle(item.id)}
                      />
                      <span className="picker-option-text">{item.text}</span>
                      {added ? (
                        <span className="picker-option-tag">{t('coffeeChats.picker.inChat')}</span>
                      ) : (
                        item.source === 'custom' && <span className="picker-option-tag">{t('coffeeChats.bank.custom')}</span>
                      )}
                    </label>
                  )
                })}
              </div>
            ))}
          </fieldset>
        )}
      </form>
    </Modal>
  )
}
