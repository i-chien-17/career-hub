import { ArrowDown, ArrowLeft, ArrowUp, FileSearch, Link2, ListPlus, MessageSquareText, Pencil, Plus, Trash2, UserPlus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import BulletList from '../../components/ui/BulletList.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FormField from '../../components/ui/FormField.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { selectedQuestionText } from '../../config/coffeeChatQuestions.js'
import { MEETING_TYPES, ROADMAP_ACTION_STATUSES, getLabel } from '../../data/schema.js'
import {
  addEntries,
  answeredCount,
  applyEntryEdits,
  chatOnlyEntry,
  chatQuestions,
  chatRoadmapActions,
  chatTitle,
  moveEntry,
  removeEntry,
} from '../../selectors/coffeeChats.js'
import {
  contactCompany,
  contactDefaultsFromChat,
  contactHref,
  linkChatToContact,
  pendingContactLink,
  suggestContactForChat,
} from '../../selectors/contacts.js'
import { actionPlace } from '../../selectors/roadmap.js'
import { recordName, recordsByIds, taxonomyHref } from '../../selectors/taxonomy.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate, formatTimestamp } from '../../utils/format.js'
import AnswersModal from './AnswersModal.jsx'
import ChatStatusSelect from './ChatStatusSelect.jsx'
import ContactFormModal from '../contacts/ContactFormModal.jsx'
import RoadmapFormModal from '../roadmap/RoadmapFormModal.jsx'
import CoffeeChatFormModal from './CoffeeChatFormModal.jsx'
import FollowUpsSection from './FollowUpsSection.jsx'
import LinkContactModal from './LinkContactModal.jsx'
import QuestionPickerModal from './QuestionPickerModal.jsx'
import AiPromptButton from '../aiPrompt/AiPromptButton.jsx'
import MarkdownExportButton from '../markdownExport/MarkdownExportButton.jsx'
import Rich from '../../i18n/Rich.jsx'
import { t } from '../../i18n/index.js'

/**
 * Coffee chat details (V0.3 §3.4 B/C): questions (from the bank or written
 * for this chat), answers, reflection, and follow-up actions.
 * Built-in questions are shown in the interface language (D17).
 *
 * V0.4 (§4.5, F03): the linked contact, or Create / Link Contact (FR-CM-10);
 * general notes and key takeaways; follow-ups with Add to Roadmap (FR-CH-04,
 * FR-CH-12); the actions created from this chat; company, role, and
 * knowledge links (FR-CH-06).
 */
export default function CoffeeChatDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const [dialog, setDialog] = useState(null) // 'edit' | 'delete' | 'picker' | 'answers' | 'createContact' | 'linkContact'
  const [toRoadmap, setToRoadmap] = useState(null) // follow-up being added to the Roadmap
  // Contact created from this chat whose link (the second write) failed; retried with the same id.
  const [pendingContactId, setPendingContactId] = useState(null)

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

  /**
   * Links the chat to a contact (just created from it, suggested, or a retry);
   * the snapshot fields are kept. If the link fails, a contact created from
   * this chat stays, and the page offers to link it again (same id: no
   * second contact is created).
   */
  const linkContact = (contact) => {
    const outcome = linkChatToContact(updateRecord, chat.id, contact.id)
    if (outcome.status === 'linked') {
      setPendingContactId(null)
      showToast({ message: t('coffeeChats.contact.linked', { name: contact.name }) })
    } else if (outcome.status === 'gone') {
      showToast({ type: 'error', message: t('coffeeChats.gone') })
    } else {
      setPendingContactId(contact.id)
    }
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
            <AiPromptButton templateId="coffeeChatSummary" collection="coffeeChats" recordId={chat.id} />
            <MarkdownExportButton collection="coffeeChats" record={chat} />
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
        <ContactSection
          chat={chat}
          workspace={workspace}
          pending={pendingContactLink(workspace, chat, pendingContactId)}
          onCreate={() => setDialog('createContact')}
          onLink={() => setDialog('linkContact')}
          onLinkContact={linkContact}
        />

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
          {chat.generalNotes || chat.keyTakeaways.length > 0 || chat.reflection ? (
            <DetailList
              items={[
                { label: t('fields.coffeeChats.generalNotes'), value: chat.generalNotes, wide: true },
                { label: t('fields.coffeeChats.keyTakeaways'), value: chat.keyTakeaways.length > 0 && <BulletList items={chat.keyTakeaways} />, wide: true },
                { label: t('fields.coffeeChats.reflection'), value: chat.reflection, wide: true },
              ]}
            />
          ) : (
            <p className="text-muted">{t('coffeeChats.notes.empty')}</p>
          )}
        </section>

        <FollowUpsSection chat={chat} onToRoadmap={setToRoadmap} />

        <RoadmapActionsSection chat={chat} workspace={workspace} />

        <LinksSection chat={chat} workspace={workspace} />
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(chat.createdAt), updated: formatTimestamp(chat.updatedAt) })}
      </p>

      {dialog === 'edit' && <CoffeeChatFormModal record={chat} onClose={close} />}
      {dialog === 'createContact' && (
        <ContactFormModal
          record={null}
          defaults={contactDefaultsFromChat(chat)}
          note={t('contacts.fromChat.note')}
          onSaved={(contact) => linkContact(contact)}
          onClose={close}
        />
      )}
      {dialog === 'linkContact' && <LinkContactModal chat={chat} onClose={close} />}
      {toRoadmap && (
        <RoadmapFormModal
          collection="roadmapActions"
          record={null}
          fromChat={{ coffeeChatId: chat.id, title: toRoadmap.text }}
          onClose={() => setToRoadmap(null)}
        />
      )}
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

/** Linked contact, or the actions to create or link one (FR-CM-10). */
function ContactSection({ chat, workspace, pending, onCreate, onLink, onLinkContact }) {
  const contact = chat.contactId ? workspace.contacts.find((c) => c.id === chat.contactId) : null
  const suggestion = contact || pending ? null : suggestContactForChat(workspace, chat)

  return (
    <section className="card detail-section" aria-labelledby="chat-contact">
      <h2 id="chat-contact" className="section-title">
        {t('coffeeChats.contact.title')}
      </h2>
      {contact ? (
        <p className="chat-contact">
          <Link className="related-title" to={contactHref(contact.id)}>
            {contact.name}
          </Link>
          {(contact.jobTitle || contactCompany(workspace, contact)) && (
            <span className="text-muted">{[contact.jobTitle, contactCompany(workspace, contact)].filter(Boolean).join(' · ')}</span>
          )}
        </p>
      ) : (
        <>
          <p className="text-muted">{t('coffeeChats.contact.none')}</p>
          {pending && (
            <div className="link-failed" role="alert">
              <p>
                <Rich
                  text={t('coffeeChats.contact.linkFailed')}
                  values={{ name: <Link to={contactHref(pending.id)}>{pending.name}</Link> }}
                />
              </p>
              <Button size="sm" variant="primary" icon={Link2} onClick={() => onLinkContact(pending)}>
                {t('coffeeChats.contact.linkAgain')}
              </Button>
            </div>
          )}
          {suggestion && (
            <p className="entity-suggestion" role="status">
              <span>{t('coffeeChats.contact.suggest', { name: suggestion.name })}</span>
              <Button size="sm" onClick={() => onLinkContact(suggestion)}>
                {t('coffeeChats.contact.linkIt')}
              </Button>
            </p>
          )}
          <div className="section-actions">
            {/* Hidden while a created contact waits to be linked, so it is not created twice. */}
            {!pending && (
              <Button icon={UserPlus} onClick={onCreate}>
                {t('coffeeChats.contact.create')}
              </Button>
            )}
            <Button icon={Link2} onClick={onLink}>
              {t('coffeeChats.contact.link')}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

/** Roadmap actions created from this chat (FR-CH-12). */
function RoadmapActionsSection({ chat, workspace }) {
  const actions = chatRoadmapActions(workspace, chat.id)
  return (
    <section className="card detail-section" aria-labelledby="chat-roadmap">
      <h2 id="chat-roadmap" className="section-title">
        {t('coffeeChats.roadmap.title')}
      </h2>
      {actions.length === 0 ? (
        <p className="text-muted">{t('coffeeChats.roadmap.empty')}</p>
      ) : (
        <ul className="related-list">
          {actions.map((action) => {
            const { goal, milestone } = actionPlace(workspace, action)
            return (
              <li key={action.id}>
                {goal ? (
                  <Link className="related-title" to={`/roadmap/${goal.id}`}>
                    {action.title}
                  </Link>
                ) : (
                  <span className="related-title">{action.title}</span>
                )}
                <span className="text-muted">
                  {[goal && milestone && t('coffeeChats.roadmap.place', { goal: goal.title, milestone: milestone.title }), getLabel(ROADMAP_ACTION_STATUSES, action.status)]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** Company, role, and knowledge links (FR-CH-06). */
function LinksSection({ chat, workspace }) {
  const company = chat.companyId ? workspace.companies.find((c) => c.id === chat.companyId) : null
  const role = chat.roleId ? workspace.roles.find((r) => r.id === chat.roleId) : null
  const knowledge = recordsByIds(workspace, 'knowledgeItems', chat.knowledgeIds)
  const empty = !company && !role && knowledge.length === 0

  return (
    <section className="card detail-section" aria-labelledby="chat-links">
      <h2 id="chat-links" className="section-title">
        {t('coffeeChats.links.title')}
      </h2>
      {empty ? (
        <p className="text-muted">{t('coffeeChats.links.empty')}</p>
      ) : (
        <DetailList
          items={[
            {
              label: t('fields.coffeeChats.companyId'),
              value: company && (
                <Link className="tag tag--link" to={taxonomyHref('companies', company.id)}>
                  {company.name}
                </Link>
              ),
            },
            {
              label: t('fields.coffeeChats.roleId'),
              value: role && (
                <Link className="tag tag--link" to={taxonomyHref('roles', role.id)}>
                  {role.name}
                </Link>
              ),
            },
            {
              label: t('fields.coffeeChats.knowledgeIds'),
              wide: true,
              value: knowledge.length > 0 && (
                <ul className="tag-list">
                  {knowledge.map((item) => (
                    <li key={item.id}>
                      <Link className="tag tag--link" to={`/knowledge/${item.id}`}>
                        {recordName(item)}
                      </Link>
                    </li>
                  ))}
                </ul>
              ),
            },
          ]}
        />
      )}
    </section>
  )
}
