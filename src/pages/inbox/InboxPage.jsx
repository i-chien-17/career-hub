import { Archive, ArchiveRestore, Inbox, Pencil, SearchX, Trash2 } from 'lucide-react'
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
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp, pluralize } from '../../utils/format.js'
import InboxItemFormModal from './InboxItemFormModal.jsx'
import InboxQuickAdd from './InboxQuickAdd.jsx'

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
      showToast({ message: archived ? 'Archived. Find it under Archived.' : 'Moved back to the Inbox.' })
      refocus(index)
    } else if (result.notFound) {
      showToast({ type: 'error', message: 'This item no longer exists.' })
    }
  }

  return (
    <>
      <PageHeader
        title="Career Inbox"
        description="Capture career ideas, questions, goals, and resources before they get lost. Sort them out later."
      />

      <div ref={quickAddRef}>
        <InboxQuickAdd key={added} autoFocus={added > 0} onAdded={() => setAdded((n) => n + 1)} />
      </div>

      <Tabs
        tabs={INBOX_VIEWS.map((view) => ({ ...view, count: counts[view.key] }))}
        activeKey={query.view}
        idPrefix="inbox-views"
        label="Inbox views"
        onChange={(view) => updateQuery({ view })}
      />

      <div role="tabpanel" id="inbox-views-panel" aria-labelledby={`inbox-views-tab-${query.view}`} className="list-panel">
        <div className="toolbar">
          <SearchInput label="Search inbox" placeholder="Search text or links…" value={query.q} onChange={(q) => updateQuery({ q })} />
          <FilterSelect label="Type" allLabel="All types" options={INBOX_TYPES} value={query.type} onChange={(type) => updateQuery({ type })} />
        </div>

        {filtered && (
          <div className="list-meta">
            <p className="list-count" role="status">
              Showing {pluralize(rows.length, 'item')} of {counts[query.view]}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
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
                    {item.archivedAt ? `Archived ${formatTimestamp(item.archivedAt)}` : `Added ${formatTimestamp(item.createdAt)}`}
                  </span>
                </div>
                <p className="inbox-item-content">{item.content}</p>
                {item.url && <ExternalLink href={item.url} className="inbox-item-link" />}
                <div className="inbox-item-actions">
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(item)} aria-label={`Edit: ${preview(item.content)}`}>
                    Edit
                  </Button>
                  {item.archivedAt ? (
                    <Button size="sm" variant="ghost" icon={ArchiveRestore} onClick={() => setArchived(item, index, false)} aria-label={`Move back to Inbox: ${preview(item.content)}`}>
                      Move to Inbox
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" icon={Archive} onClick={() => setArchived(item, index, true)} aria-label={`Archive: ${preview(item.content)}`}>
                      Archive
                    </Button>
                  )}
                  <Button size="sm" variant="ghost-danger" icon={Trash2} onClick={() => setDeleting(item)} aria-label={`Delete: ${preview(item.content)}`}>
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : filtered ? (
          <div className="card">
            <EmptyState icon={SearchX} title="No matching items" description="Try a different search or clear the filters." action={<Button onClick={clearFilters}>Clear filters</Button>} />
          </div>
        ) : (
          <div className="card">
            {query.view === 'archived' ? (
              <EmptyState icon={Archive} title="No archived items" description="Items you archive are kept here." />
            ) : (
              <EmptyState icon={Inbox} title="Your inbox is empty" description="Use the box above to capture an idea, question, goal, or resource." />
            )}
          </div>
        )}
      </div>

      {editing && <InboxItemFormModal record={editing} onClose={() => setEditing(null)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="inboxItems"
        record={deleting}
        recordNoun="inbox item"
        recordLabel={deleting ? preview(deleting.content) : ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
