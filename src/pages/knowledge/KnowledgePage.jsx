import { BookOpen, Plus, SearchX, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import AiImportFlow from '../aiImport/AiImportFlow.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FilterChip from '../../components/ui/FilterChip.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { KNOWLEDGE_CATEGORIES, READ_STATUSES, getLabel } from '../../data/schema.js'
import {
  DEFAULT_KNOWLEDGE_QUERY,
  KNOWLEDGE_SORT_OPTIONS,
  countByCategory,
  filterKnowledge,
  hasActiveKnowledgeFilters,
  parseKnowledgeQuery,
  sortKnowledge,
  toKnowledgeSearchParams,
} from '../../selectors/knowledge.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import KnowledgeFormModal from './KnowledgeFormModal.jsx'
import KnowledgeViewTabs, { KNOWLEDGE_VIEWS_ID } from './KnowledgeViewTabs.jsx'
import LinkedTags from './LinkedTags.jsx'
import ReadStatusSelect from './ReadStatusSelect.jsx'
import { t } from '../../i18n/index.js'

const VALUE_FILTERS = [
  { key: 'role' },
  { key: 'skill' },
  { key: 'tag' },
].map((filter) => ({
  ...filter,
  get label() {
    return t(`knowledge.valueFilter.${filter.key}`)
  },
}))

export default function KnowledgePage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new
  const [aiImporting, setAiImporting] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const query = parseKnowledgeQuery(searchParams)
  const all = workspace.knowledgeItems
  const rows = sortKnowledge(filterKnowledge(all, query), query.sort)
  const categoryCounts = useMemo(() => countByCategory(all), [all])

  const updateQuery = (changes) => setSearchParams(toKnowledgeSearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () =>
    setSearchParams(toKnowledgeSearchParams({ ...DEFAULT_KNOWLEDGE_QUERY, sort: query.sort }), { replace: true })

  const activeTab = query.category || 'all'
  const tabs = [
    { key: 'all', label: t('common.all'), count: all.length },
    // Full category names (V0.4): the short ones ("Industry", "Role") would repeat the Industries / Roles sections above.
    ...KNOWLEDGE_CATEGORIES.map((c) => ({ key: c.value, label: c.label, count: categoryCounts[c.value] })),
  ]
  const valueChips = VALUE_FILTERS.filter(({ key }) => query[key])
  const filtered = hasActiveKnowledgeFilters(query)

  const columns = [
    {
      key: 'title',
      header: t('fields.common.title'),
      primary: true,
      render: (k) => (
        <Link className="record-link" to={`/knowledge/${k.id}`}>
          {k.title}
        </Link>
      ),
    },
    { key: 'category', header: t('fields.common.category'), render: (k) => getLabel(KNOWLEDGE_CATEGORIES, k.category) },
    { key: 'source', header: t('fields.common.source') },
    { key: 'createdAt', header: t('knowledge.columns.added'), render: (k) => formatTimestamp(k.createdAt) },
    { key: 'readStatus', header: t('fields.common.readStatus'), render: (k) => <ReadStatusSelect item={k} /> },
    {
      key: 'tags',
      header: t('fields.common.tags'),
      render: (k) =>
        k.tags.length ? (
          <LinkedTags items={k.tags} param="tag" label={t('knowledge.tagsFor', { title: k.title })} max={3} />
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (k) => (
        <RowActions
          recordLabel={k.title}
          onView={() => navigate(`/knowledge/${k.id}`)}
          onEdit={() => setFormRecord(k)}
          onDelete={() => setDeleting(k)}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title={t('knowledge.title')}
        description={t('knowledge.description')}
        actions={
          <>
            <Button icon={Sparkles} onClick={() => setAiImporting(true)}>
              {t('aiImport.open')}
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
              {t('knowledge.add')}
            </Button>
          </>
        }
      />

      <KnowledgeViewTabs active="articles" />

      <div role="tabpanel" id={`${KNOWLEDGE_VIEWS_ID}-panel`} aria-labelledby={`${KNOWLEDGE_VIEWS_ID}-tab-articles`}>
      <Tabs
        tabs={tabs}
        activeKey={activeTab}
        idPrefix="knowledge-categories"
        label={t('knowledge.categories')}
        onChange={(key) => updateQuery({ category: key === 'all' ? '' : key })}
      />

      <div
        role="tabpanel"
        id="knowledge-categories-panel"
        aria-labelledby={`knowledge-categories-tab-${activeTab}`}
        className="list-panel"
      >
        <div className="toolbar">
          <SearchInput
            label={t('knowledge.searchLabel')}
            placeholder={t('knowledge.searchPlaceholder')}
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label={t('fields.common.readStatus')}
            allLabel={t('knowledge.allReadStatuses')}
            options={READ_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
          <FilterSelect
            label={t('knowledge.sortBy')}
            allLabel={null}
            options={KNOWLEDGE_SORT_OPTIONS}
            value={query.sort}
            onChange={(sort) => updateQuery({ sort })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            {valueChips.map(({ key, label }) => (
              <FilterChip key={key} label={t('knowledge.chip', { label, value: query[key] })} onRemove={() => updateQuery({ [key]: '' })} />
            ))}
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.knowledgeItems', { count: rows.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t('knowledge.caption')}
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title={t('knowledge.emptyTitle')}
                description={t('knowledge.emptyText')}
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    {t('knowledge.add')}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t('knowledge.noMatchTitle')}
                description={t('listPage.noMatchText')}
                action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
              />
            )
          }
        />
      </div>
      </div>

      {formRecord !== undefined && <KnowledgeFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      {aiImporting && <AiImportFlow initialType="knowledgeItems" onClose={() => setAiImporting(false)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="knowledgeItems"
        record={deleting}
        recordLabel={deleting?.title}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
