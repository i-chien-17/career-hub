import { Plus, SearchX, UsersRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FilterChip from '../../components/ui/FilterChip.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import {
  CONTACT_SORT_OPTIONS,
  DEFAULT_CONTACT_QUERY,
  contactCompany,
  contactHref,
  countContactChats,
  filterContacts,
  hasActiveContactFilters,
  parseContactQuery,
  sortContacts,
  toContactSearchParams,
} from '../../selectors/contacts.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import ContactFormModal from './ContactFormModal.jsx'
import { t } from '../../i18n/index.js'

const dash = <span className="text-muted">—</span>

/** Contacts list (V0.4 FR-CM-01, FR-CM-02): search, tag filter, sorting. */
export default function ContactsPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new
  const [deleting, setDeleting] = useState(null)

  const query = parseContactQuery(searchParams)
  const all = workspace.contacts
  const rows = sortContacts(filterContacts(workspace, all, query), query.sort)
  const chatCounts = useMemo(() => countContactChats(workspace), [workspace])
  const filtered = hasActiveContactFilters(query)

  const updateQuery = (changes) => setSearchParams(toContactSearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () => setSearchParams(toContactSearchParams({ ...DEFAULT_CONTACT_QUERY, sort: query.sort }), { replace: true })

  const columns = [
    {
      key: 'name',
      header: t('fields.contacts.name'),
      primary: true,
      render: (c) => (
        <Link className="record-link" to={contactHref(c.id)}>
          {c.name}
        </Link>
      ),
    },
    { key: 'company', header: t('fields.contacts.companyName'), render: (c) => contactCompany(workspace, c) || dash },
    { key: 'jobTitle', header: t('fields.contacts.jobTitle'), render: (c) => c.jobTitle || dash },
    { key: 'chats', header: t('contacts.columns.chats'), render: (c) => chatCounts.get(c.id) ?? 0 },
    {
      key: 'tags',
      header: t('fields.common.tags'),
      render: (c) =>
        c.tags.length ? (
          <ul className="tag-list" aria-label={t('contacts.tagsFor', { name: c.name })}>
            {c.tags.slice(0, 3).map((tag) => (
              <li key={tag}>
                <button type="button" className="tag tag--link" onClick={() => updateQuery({ tag })} aria-label={t('contacts.showWithTag', { tag })}>
                  {tag}
                </button>
              </li>
            ))}
            {c.tags.length > 3 && <li className="tag tag--more">{`+${c.tags.length - 3}`}</li>}
          </ul>
        ) : (
          dash
        ),
    },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (c) => (
        <RowActions
          recordLabel={c.name}
          onView={() => navigate(contactHref(c.id))}
          onEdit={() => setFormRecord(c)}
          onDelete={() => setDeleting(c)}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title={t('contacts.title')}
        description={t('contacts.description')}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
            {t('contacts.add')}
          </Button>
        }
      />

      <div className="list-panel">
        <div className="toolbar">
          <SearchInput label={t('contacts.searchLabel')} placeholder={t('contacts.searchPlaceholder')} value={query.q} onChange={(q) => updateQuery({ q })} />
          <FilterSelect label={t('contacts.sortBy')} allLabel={null} options={CONTACT_SORT_OPTIONS} value={query.sort} onChange={(sort) => updateQuery({ sort })} />
        </div>

        {filtered && (
          <div className="list-meta">
            {query.tag && (
              <FilterChip label={t('contacts.chip', { label: t('contacts.tagLabel'), value: query.tag })} onRemove={() => updateQuery({ tag: '' })} />
            )}
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.contacts', { count: rows.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t('contacts.caption')}
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={UsersRound}
                title={t('contacts.emptyTitle')}
                description={t('contacts.emptyText')}
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    {t('contacts.add')}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t('contacts.noMatchTitle')}
                description={t('listPage.noMatchText')}
                action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && <ContactFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="contacts"
        record={deleting}
        recordLabel={deleting?.name}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
