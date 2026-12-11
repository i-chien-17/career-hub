import { Building2, Factory, Plus, SearchX, UserRound } from 'lucide-react'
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
  DEFAULT_TAXONOMY_QUERY,
  TAXONOMY_SORT_OPTIONS,
  countArticleLinks,
  filterTaxonomy,
  hasActiveTaxonomyFilters,
  parseTaxonomyQuery,
  sortTaxonomy,
  taxonomyHref,
  toTaxonomySearchParams,
} from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import KnowledgeViewTabs, { KNOWLEDGE_VIEWS_ID } from './KnowledgeViewTabs.jsx'
import TaxonomyFormModal from './TaxonomyFormModal.jsx'
import { t } from '../../i18n/index.js'

const ICONS = { industries: Factory, companies: Building2, roles: UserRound }

/**
 * Industries, Companies or Roles list inside the Knowledge Library
 * (V0.4 FR-KT-01–04, FR-KT-12). Name search, tag filter, and sorting.
 */
export default function TaxonomyPage({ collection }) {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new
  const [deleting, setDeleting] = useState(null)

  const query = parseTaxonomyQuery(searchParams)
  const all = workspace[collection]
  const rows = sortTaxonomy(filterTaxonomy(all, query), query.sort)
  const articleCounts = useMemo(() => countArticleLinks(workspace, collection), [workspace, collection])
  const filtered = hasActiveTaxonomyFilters(query)
  const key = (name) => `taxonomy.${collection}.${name}`

  const updateQuery = (changes) => setSearchParams(toTaxonomySearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () => setSearchParams(toTaxonomySearchParams({ ...DEFAULT_TAXONOMY_QUERY, sort: query.sort }), { replace: true })

  const columns = [
    {
      key: 'name',
      header: t(`fields.${collection}.name`),
      primary: true,
      render: (r) => (
        <Link className="record-link" to={taxonomyHref(collection, r.id)}>
          {r.name}
        </Link>
      ),
    },
    {
      key: 'description',
      header: t('fields.common.description'),
      render: (r) => (r.description ? <span className="text-clamp">{r.description}</span> : <span className="text-muted">—</span>),
    },
    { key: 'articles', header: t('taxonomy.columns.articles'), render: (r) => articleCounts.get(r.id) ?? 0 },
    {
      key: 'tags',
      header: t('fields.common.tags'),
      render: (r) =>
        r.tags.length ? (
          <ul className="tag-list" aria-label={t('taxonomy.tagsFor', { name: r.name })}>
            {r.tags.slice(0, 3).map((tag) => (
              <li key={tag}>
                <button type="button" className="tag tag--link" onClick={() => updateQuery({ tag })} aria-label={t('taxonomy.showWithTag', { tag })}>
                  {tag}
                </button>
              </li>
            ))}
            {r.tags.length > 3 && <li className="tag tag--more">{`+${r.tags.length - 3}`}</li>}
          </ul>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (r) => (
        <RowActions
          recordLabel={r.name}
          onView={() => navigate(taxonomyHref(collection, r.id))}
          onEdit={() => setFormRecord(r)}
          onDelete={() => setDeleting(r)}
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
          <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
            {t(key('add'))}
          </Button>
        }
      />

      <KnowledgeViewTabs active={collection} />

      <div role="tabpanel" id={`${KNOWLEDGE_VIEWS_ID}-panel`} aria-labelledby={`${KNOWLEDGE_VIEWS_ID}-tab-${collection}`} className="list-panel">
        <p className="section-description">{t(key('description'))}</p>
        <div className="toolbar">
          <SearchInput label={t(key('searchLabel'))} placeholder={t('taxonomy.searchPlaceholder')} value={query.q} onChange={(q) => updateQuery({ q })} />
          <FilterSelect
            label={t('knowledge.sortBy')}
            allLabel={null}
            options={TAXONOMY_SORT_OPTIONS}
            value={query.sort}
            onChange={(sort) => updateQuery({ sort })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            {query.tag && <FilterChip label={t('knowledge.chip', { label: t('knowledge.valueFilter.tag'), value: query.tag })} onRemove={() => updateQuery({ tag: '' })} />}
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t(`records.count.${collection}`, { count: rows.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t(key('caption'))}
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={ICONS[collection]}
                title={t(key('emptyTitle'))}
                description={t(key('emptyText'))}
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    {t(key('add'))}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t(key('noMatchTitle'))}
                description={t('listPage.noMatchText')}
                action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && <TaxonomyFormModal collection={collection} record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection={collection}
        record={deleting}
        recordLabel={deleting?.name}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
