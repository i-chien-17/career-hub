import { Coffee, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import TabSection from '../../components/workspace/TabSection.jsx'
import { COFFEE_CHAT_STATUSES, MEETING_TYPES, getLabel } from '../../data/schema.js'
import {
  DEFAULT_CHAT_QUERY,
  answeredCount,
  chatTitle,
  filterChats,
  hasActiveChatFilters,
  parseChatQuery,
  sortChats,
} from '../../selectors/coffeeChats.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate } from '../../utils/format.js'
import ChatStatusSelect from './ChatStatusSelect.jsx'
import CoffeeChatFormModal from './CoffeeChatFormModal.jsx'
import { t } from '../../i18n/index.js'

/** Coffee chat records (V0.3 §3.4 B/C). Filters live in the URL: ?q= &status= */
export default function ChatsTab() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new, object: edit
  const [deleting, setDeleting] = useState(null)

  const query = parseChatQuery(searchParams)
  const all = workspace.coffeeChats
  const rows = sortChats(filterChats(all, query))
  const filtered = hasActiveChatFilters(query)

  const updateQuery = (changes) => {
    const next = { ...query, ...changes }
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(next)) if (value && value !== DEFAULT_CHAT_QUERY[key]) params.set(key, value)
    setSearchParams(params, { replace: true })
  }
  const clearFilters = () => setSearchParams({}, { replace: true })

  const addButton = (
    <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
      {t('coffeeChats.add')}
    </Button>
  )

  const columns = [
    {
      key: 'chat',
      header: t('coffeeChats.columns.chat'),
      primary: true,
      render: (chat) => (
        <Link className="record-link record-link--stacked" to={`/coffee-chats/${chat.id}`}>
          <span>{chatTitle(chat)}</span>
          {chat.jobTitle && <span className="record-subtitle">{chat.jobTitle}</span>}
        </Link>
      ),
    },
    {
      key: 'date',
      header: t('coffeeChats.columns.date'),
      render: (chat) => (
        <span className="deadline">
          <span>{formatDate(chat.meetingDate)}</span>
          <span className="text-muted">
            {[chat.meetingTime, chat.meetingType && getLabel(MEETING_TYPES, chat.meetingType)].filter(Boolean).join(' · ')}
          </span>
        </span>
      ),
    },
    {
      key: 'questions',
      header: t('coffeeChats.columns.questions'),
      render: (chat) => {
        const { answered, total } = answeredCount(chat)
        return total === 0 ? (
          <span className="text-muted">{t('coffeeChats.noQuestions')}</span>
        ) : (
          t('coffeeChats.answered', { answered, total })
        )
      },
    },
    { key: 'status', header: t('fields.coffeeChats.status'), render: (chat) => <ChatStatusSelect chat={chat} /> },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (chat) => (
        <RowActions
          recordLabel={chatTitle(chat)}
          onView={() => navigate(`/coffee-chats/${chat.id}`)}
          onEdit={() => setFormRecord(chat)}
          onDelete={() => setDeleting(chat)}
        />
      ),
    },
  ]

  return (
    <TabSection
      title={t('coffeeChats.tabs.chats')}
      description={t('coffeeChats.privacyNote')}
      addLabel={t('coffeeChats.add')}
      onAdd={() => setFormRecord(null)}
    >

      <div className="list-panel">
        <div className="toolbar">
          <SearchInput
            label={t('coffeeChats.searchLabel')}
            placeholder={t('coffeeChats.searchPlaceholder')}
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label={t('fields.coffeeChats.status')}
            allLabel={t('coffeeChats.allStatuses')}
            options={COFFEE_CHAT_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.coffeeChats', { count: rows.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t('coffeeChats.caption')}
          emptyState={
            all.length === 0 ? (
              <EmptyState icon={Coffee} title={t('coffeeChats.emptyTitle')} description={t('coffeeChats.emptyText')} action={addButton} />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t('coffeeChats.noMatchTitle')}
                description={t('listPage.noMatchText')}
                action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && (
        <CoffeeChatFormModal
          record={formRecord}
          onSaved={(saved) => formRecord === null && saved.id && navigate(`/coffee-chats/${saved.id}`)}
          onClose={() => setFormRecord(undefined)}
        />
      )}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="coffeeChats"
        record={deleting}
        recordLabel={deleting ? chatTitle(deleting) : ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </TabSection>
  )
}
