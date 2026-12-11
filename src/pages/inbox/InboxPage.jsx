import { Archive, ArchiveRestore, Inbox, Pencil, SearchX, Sparkles, Trash2, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { importTypeForInboxItem } from '../../data/aiImport.js'
import { INBOX_TYPES, getLabel } from '../../data/schema.js'
import {
  INBOX_VIEWS,
  countInboxViews,
  filterInboxItems,
  hasActiveInboxFilters,
  parseInboxQuery,
  sortInboxItems,
  toInboxSearchParams,
} from '../../selectors/inbox.js'
import { contactDefaultsFromInbox } from '../../selectors/contacts.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import AiPromptButton from '../aiPrompt/AiPromptButton.jsx'
import { formatTimestamp } from '../../utils/format.js'
import AiImportFlow from '../aiImport/AiImportFlow.jsx'
import ContactFormModal from '../contacts/ContactFormModal.jsx'
import InboxItemFormModal from './InboxItemFormModal.jsx'
import InboxQuickAdd from './InboxQuickAdd.jsx'
import { t } from '../../i18n/index.js'

const preview = (text) => (text.length > 60 ? `${text.slice(0, 57)}…` : text)

/**
 * Career Inbox (V0.2 §3.7): quick capture of ideas, questions, goals, and
 * resources. ?view=archived shows archived items; ?q= and ?type= filter.
 */
export default function InboxPage() {
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [added, setAdded] = useState(0) // remount key for the quick-add form
  const [editing, setEditing] = useState(null)
  const [importing, setImporting] = useState(null) // inbox item being imported with AI (P7)
  const [contactFrom, setContactFrom] = useState(null) // inbox item a contact is being created from (V0.4 FR-CM-07)
  const [deleting, setDeleting] = useState(null)
  const listRef = useRef(null)
  const quickAddRef = useRef(null)

  const query = parseInboxQuery(searchParams)
  const all = workspace.inboxItems
  const counts = countInboxViews(all)
  const rows = sortInboxItems(filterInboxItems(all, query), query.view)
  const filtered = hasActiveInboxFilters(query)
  const updateQuery = (changes) => setSearchParams(toInboxSearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () => updateQuery({ q: '', type: '' })

  /** After an item leaves the list, keep focus nearby: the item now at the same position, else the quick-add box. */
  const refocus = (index) => {
    requestAnimationFrame(() => {
      const items = listRef.current?.querySelectorAll('.inbox-item') ?? []
      const target = items[Math.min(index, items.length - 1)]
      ;(target?.querySelector('button') ?? quickAddRef.current?.querySelector('textarea'))?.focus()
    })
  }

  const setArchived = (item, index, archived) => {
    const result = updateRecord('inboxItems', item.id, { archivedAt: archived ? new Date().toISOString() : null })
    if (result.ok) {
      showToast({ message: archived ? t('inbox.archivedToast') : t('inbox.restoredToast') })
      refocus(index)
    } else if (result.notFound) {
      showToast({ type: 'error', message: t('inbox.gone') })
    }
  }

  return (
    <>
      <PageHeader
        title={t('inbox.title')}
        description={t('inbox.description')}
        actions={<AiPromptButton templateId="inboxAnalysis" collection="inboxItems" />}
      />

      <div ref={quickAddRef}>
        <InboxQuickAdd key={added} autoFocus={added > 0} onAdded={() => setAdded((n) => n + 1)} />
      </div>

      <Tabs
        tabs={INBOX_VIEWS.map((view) => ({ ...view, count: counts[view.key] }))}
        activeKey={query.view}
        idPrefix="inbox-views"
        label={t('inbox.views')}
        onChange={(view) => updateQuery({ view })}
      />

      <div role="tabpanel" id="inbox-views-panel" aria-labelledby={`inbox-views-tab-${query.view}`} className="list-panel">
        <div className="toolbar">
          <SearchInput
            label={t('inbox.searchLabel')}
            placeholder={t('inbox.searchPlaceholder')} value={query.q} onChange={(q) => updateQuery({ q })} />
          <FilterSelect
            label={t('fields.common.type')}
            allLabel={t('inbox.allTypes')} options={INBOX_TYPES} value={query.type} onChange={(type) => updateQuery({ type })} />
        </div>

        {filtered && (
          <div className="list-meta">
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.inboxItems', { count: rows.length }), total: counts[query.view] })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        {rows.length ? (
          <ul ref={listRef} className="inbox-list">
            {rows.map((item, index) => (
              <li key={item.id} className="card inbox-item">
                <div className="inbox-item-meta">
                  <span className={`tag inbox-type inbox-type--${item.type}`}>{getLabel(INBOX_TYPES, item.type)}</span>
                  <span className="text-muted">
                    {item.archivedAt
                      ? t('inbox.archivedOn', { date: formatTimestamp(item.archivedAt) })
                      : t('inbox.addedOn', { date: formatTimestamp(item.createdAt) })}
                  </span>
                </div>
                <p className="inbox-item-content">{item.content}</p>
                {item.url && <ExternalLink href={item.url} className="inbox-item-link" />}
                <div className="inbox-item-actions">
                  <Button size="sm" variant="ghost" icon={Sparkles} onClick={() => setImporting(item)} aria-label={t('inbox.importAria', { text: preview(item.content) })}>
                    {t('aiImport.open')}
                  </Button>
                  <Button size="sm" variant="ghost" icon={UserPlus} onClick={() => setContactFrom(item)} aria-label={t('contacts.fromInbox.aria', { text: preview(item.content) })}>
                    {t('contacts.fromInbox.action')}
                  </Button>
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(item)} aria-label={t('inbox.editAria', { text: preview(item.content) })}>
                    {t('common.edit')}
                  </Button>
                  {item.archivedAt ? (
                    <Button size="sm" variant="ghost" icon={ArchiveRestore} onClick={() => setArchived(item, index, false)} aria-label={t('inbox.restoreAria', { text: preview(item.content) })}>
                      {t('inbox.restore')}
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" icon={Archive} onClick={() => setArchived(item, index, true)} aria-label={t('inbox.archiveAria', { text: preview(item.content) })}>
                      {t('inbox.archive')}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost-danger" icon={Trash2} onClick={() => setDeleting(item)} aria-label={t('inbox.deleteAria', { text: preview(item.content) })}>
                    {t('common.delete')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : filtered ? (
          <div className="card">
            <EmptyState
              icon={SearchX}
              title={t('inbox.noMatchTitle')}
              description={t('listPage.noMatchText')}
              action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
            />
          </div>
        ) : (
          <div className="card">
            {query.view === 'archived' ? (
              <EmptyState icon={Archive} title={t('inbox.noArchivedTitle')} description={t('inbox.noArchivedText')} />
            ) : (
              <EmptyState icon={Inbox} title={t('inbox.emptyTitle')} description={t('inbox.emptyText')} />
            )}
          </div>
        )}
      </div>

      {editing && <InboxItemFormModal record={editing} onClose={() => setEditing(null)} />}
      {/* The inbox item is not changed: no archive, no link (FR-CM-07: manual prefill, no AI). */}
      {contactFrom && (
        <ContactFormModal
          key={contactFrom.id}
          record={null}
          defaults={contactDefaultsFromInbox(contactFrom)}
          note={t('contacts.fromInbox.note')}
          onClose={() => setContactFrom(null)}
        />
      )}
      {importing && (
        <AiImportFlow
          key={importing.id}
          initialType={importTypeForInboxItem(importing)}
          source={{ url: importing.url ?? '', text: importing.content }}
          onClose={() => setImporting(null)}
        />
      )}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="inboxItems"
        record={deleting}
        recordLabel={deleting ? preview(deleting.content) : ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
