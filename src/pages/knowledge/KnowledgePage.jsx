import { BookOpen, Plus, SearchX } from 'lucide-react'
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
import Tabs from '../../components/ui/Tabs.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { KNOWLEDGE_CATEGORIES, READ_STATUSES, getLabel } from '../../data/schema.js'
import {
  DEFAULT_KNOWLEDGE_QUERY,
  KNOWLEDGE_SORT_OPTIONS,
  KNOWLEDGE_TAB_LABELS,
  countByCategory,
  filterKnowledge,
  hasActiveKnowledgeFilters,
  parseKnowledgeQuery,
  sortKnowledge,
  toKnowledgeSearchParams,
} from '../../selectors/knowledge.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp, pluralize } from '../../utils/format.js'
import KnowledgeFormModal from './KnowledgeFormModal.jsx'
import LinkedTags from './LinkedTags.jsx'
import ReadStatusSelect from './ReadStatusSelect.jsx'

const VALUE_FILTERS = [
  { key: 'role', label: 'Role' },
  { key: 'skill', label: 'Skill' },
  { key: 'tag', label: 'Tag' },
]

export default function KnowledgePage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new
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
    { key: 'all', label: 'All', count: all.length },
    ...KNOWLEDGE_CATEGORIES.map((c) => ({ key: c.value, label: KNOWLEDGE_TAB_LABELS[c.value], count: categoryCounts[c.value] })),
  ]
  const valueChips = VALUE_FILTERS.filter(({ key }) => query[key])
  const filtered = hasActiveKnowledgeFilters(query)

  const columns = [
    {
      key: 'title',
      header: 'Title',
      primary: true,
      render: (k) => (
        <Link className="record-link" to={`/knowledge/${k.id}`}>
          {k.title}
        </Link>
      ),
    },
    { key: 'category', header: 'Category', render: (k) => getLabel(KNOWLEDGE_CATEGORIES, k.category) },
    { key: 'source', header: 'Source' },
    { key: 'createdAt', header: 'Added', render: (k) => formatTimestamp(k.createdAt) },
    { key: 'readStatus', header: 'Reading status', render: (k) => <ReadStatusSelect item={k} /> },
    {
      key: 'tags',
      header: 'Tags',
      render: (k) =>
        k.tags.length ? (
          <LinkedTags items={k.tags} param="tag" label={`Tags for ${k.title}`} max={3} />
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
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
        title="Knowledge Library"
        description="Build your personal career knowledge base."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
            Add Knowledge
          </Button>
        }
      />

      <Tabs
        tabs={tabs}
        activeKey={activeTab}
        idPrefix="knowledge-categories"
        label="Categories"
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
            label="Search knowledge"
            placeholder="Search title, source, summary, notes, or tags…"
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label="Reading status"
            allLabel="All reading statuses"
            options={READ_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
          <FilterSelect
            label="Sort by"
            allLabel={null}
            options={KNOWLEDGE_SORT_OPTIONS}
            value={query.sort}
            onChange={(sort) => updateQuery({ sort })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            {valueChips.map(({ key, label }) => (
              <FilterChip key={key} label={`${label}: ${query[key]}`} onRemove={() => updateQuery({ [key]: '' })} />
            ))}
            <p className="list-count" role="status">
              Showing {pluralize(rows.length, 'item')} of {all.length}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption="Knowledge items"
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No knowledge saved yet"
                description="Save an article, industry research, role notes, or a career insight."
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    Add Knowledge
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title="No matching knowledge items"
                description="Try a different search or clear the filters."
                action={<Button onClick={clearFilters}>Clear filters</Button>}
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && <KnowledgeFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="knowledgeItems"
        record={deleting}
        recordNoun="knowledge item"
        recordLabel={deleting?.title}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
