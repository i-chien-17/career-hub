import { ArrowDown, ArrowLeft, ArrowUp, FileSearch, ListPlus, MessageSquareText, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FormField from '../../components/ui/FormField.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { selectedQuestionText } from '../../config/coffeeChatQuestions.js'
import { MEETING_TYPES, getLabel } from '../../data/schema.js'
import {
  addEntries,
  answeredCount,
  applyEntryEdits,
  chatOnlyEntry,
  chatQuestions,
  chatTitle,
  moveEntry,
  removeEntry,
} from '../../selectors/coffeeChats.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate, formatTimestamp } from '../../utils/format.js'
import AnswersModal from './AnswersModal.jsx'
import ChatStatusSelect from './ChatStatusSelect.jsx'
import CoffeeChatFormModal from './CoffeeChatFormModal.jsx'
import QuestionPickerModal from './QuestionPickerModal.jsx'
import { t } from '../../i18n/index.js'

/**
 * Coffee chat details (V0.3 §3.4 B/C): questions (from the bank or written
 * for this chat), answers, reflection, and follow-up actions.
 * Built-in questions are shown in the interface language (D17).
 */
export default function CoffeeChatDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const [dialog, setDialog] = useState(null) // 'edit' | 'delete' | 'picker' | 'answers'

  const chat = workspace.coffeeChats.find((c) => c.id === id)

  if (!chat) {
    return (
      <>
        <PageHeader title={t('coffeeChats.detail.title')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('coffeeChats.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to="/coffee-chats">
                {t('coffeeChats.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const title = chatTitle(chat)
  const questions = chatQuestions(chat)
  const { answered, total } = answeredCount(chat)
  const close = () => setDialog(null)

  /** Saves a new question list; returns true on success. */
  const saveQuestions = (selectedQuestions, message) => {
    const result = updateRecord('coffeeChats', chat.id, { selectedQuestions })
    if (result.ok) {
      if (message) showToast({ message })
      return true
    }
    if (result.notFound) showToast({ type: 'error', message: t('coffeeChats.gone') })
    else if (result.errors?.length) showToast({ type: 'error', message: result.errors[0].message })
    return false
  }

  const move = (entry, direction) => {
    const next = moveEntry(chat, entry.id, direction)
    if (!next || !saveQuestions(next)) return
    requestAnimationFrame(() => {
      const same = document.getElementById(`q-${direction}-${entry.id}`)
      const other = document.getElementById(`q-${direction === 'up' ? 'down' : 'up'}-${entry.id}`)
      ;(same && !same.disabled ? same : other)?.focus()
    })
  }

  const remove = (entry) => {
    if (saveQuestions(removeEntry(chat, entry.id), t('coffeeChats.questions.removed'))) {
      requestAnimationFrame(() => document.getElementById('chat-questions')?.focus())
    }
  }

  return (
    <>
      <Link className="back-link" to="/coffee-chats">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('coffeeChats.title')}
      </Link>

      <PageHeader
        title={title}
        description={chat.jobTitle}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setDialog('edit')}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDialog('delete')}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="detail-summary">
        <span>{[formatDate(chat.meetingDate), chat.meetingTime].filter(Boolean).join(' · ')}</span>
        {chat.meetingType && <span>{getLabel(MEETING_TYPES, chat.meetingType)}</span>}
        <ChatStatusSelect chat={chat} />
      </div>

      <div className="detail-layout chat-layout">
        <section className="card detail-section" aria-labelledby="chat-questions">
          <div className="section-heading-row">
            <h2 id="chat-questions" className="section-title" tabIndex={-1}>
              {t('coffeeChats.questions.title')}
              {total > 0 && <span className="section-title-meta">{t('coffeeChats.answered', { answered, total })}</span>}
            </h2>
            <div className="section-actions">
              {total > 0 && (
                <Button icon={MessageSquareText} onClick={() => setDialog('answers')}>
                  {t('coffeeChats.questions.recordAnswers')}
                </Button>
              )}
              <Button icon={ListPlus} onClick={() => setDialog('picker')}>
                {t('coffeeChats.questions.addFromBank')}
              </Button>
            </div>
          </div>

          {total === 0 ? (
            <p className="text-muted chat-questions-empty">{t('coffeeChats.questions.emptyText')}</p>
          ) : (
            <ol className="chat-question-list">
              {questions.map((entry, index) => {
                const text = selectedQuestionText(entry)
                return (
                  <li key={entry.id} className="chat-question">
                    <div className="move-buttons">
                      <Button
                        id={`q-up-${entry.id}`}
                        size="sm"
                        variant="ghost"
                        icon={ArrowUp}
                        disabled={index === 0}
                        onClick={() => move(entry, 'up')}
                        aria-label={t('coffeeChats.questions.moveUp', { text })}
                      />
                      <Button
                        id={`q-down-${entry.id}`}
                        size="sm"
                        variant="ghost"
                        icon={ArrowDown}
                        disabled={index === questions.length - 1}
                        onClick={() => move(entry, 'down')}
                        aria-label={t('coffeeChats.questions.moveDown', { text })}
                      />
                    </div>
                    <div className="chat-question-main">
                      <p className="chat-question-text">
                        <span className="answer-number">{index + 1}.</span> {text}
                        {!entry.builtinKey && <span className="question-source question-source--custom">{t('coffeeChats.questions.ownTag')}</span>}
                      </p>
                      {entry.answer ? (
                        <p className="chat-question-answer">{entry.answer}</p>
                      ) : (
                        <p className="chat-question-answer text-muted">{t('coffeeChats.questions.noAnswer')}</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost-danger"
                      icon={X}
                      onClick={() => remove(entry)}
                      aria-label={t('coffeeChats.questions.removeAria', { text })}
                    />
                  </li>
                )
              })}
            </ol>
          )}

          <OwnQuestionForm onAdd={(text) => saveQuestions(addEntries(chat, [chatOnlyEntry(text)]), t('coffeeChats.questions.added', { count: 1 }))} />
        </section>

        <section className="card detail-section" aria-labelledby="chat-notes">
          <h2 id="chat-notes" className="section-title">
            {t('coffeeChats.notes.title')}
          </h2>
          {chat.reflection || chat.followUpActions ? (
            <DetailList
              items={[
                { label: t('fields.coffeeChats.reflection'), value: chat.reflection, wide: true },
                { label: t('fields.coffeeChats.followUpActions'), value: chat.followUpActions, wide: true },
              ]}
            />
          ) : (
            <p className="text-muted">{t('coffeeChats.notes.empty')}</p>
          )}
        </section>
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(chat.createdAt), updated: formatTimestamp(chat.updatedAt) })}
      </p>

      {dialog === 'edit' && <CoffeeChatFormModal record={chat} onClose={close} />}
      {dialog === 'picker' && (
        <QuestionPickerModal
          chat={chat}
          onAdd={(entries) => saveQuestions(addEntries(chat, entries), t('coffeeChats.questions.added', { count: entries.length }))}
          onClose={close}
        />
      )}
      {dialog === 'answers' && (
        <AnswersModal
          chat={chat}
          onSave={(edits) => saveQuestions(applyEntryEdits(chat, edits), t('coffeeChats.questions.answersSaved'))}
          onClose={close}
        />
      )}

      <DeleteRecordDialog
        open={dialog === 'delete'}
        collection="coffeeChats"
        record={chat}
        recordLabel={title}
        onCancel={close}
        onDeleted={() => navigate('/coffee-chats', { replace: true })}
      />
    </>
  )
}

/** Inline form: a question written only for this chat (kept as written). */
function OwnQuestionForm({ onAdd }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const inputId = useId()

  const submit = (event) => {
    event.preventDefault()
    if (!text.trim()) {
      setError(t('coffeeChats.questions.ownRequired'))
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
      <FormField label={t('coffeeChats.questions.ownLabel')} hint={t('coffeeChats.questions.ownHint')} error={error}>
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
        {t('coffeeChats.questions.ownAdd')}
      </Button>
    </form>
  )
}
