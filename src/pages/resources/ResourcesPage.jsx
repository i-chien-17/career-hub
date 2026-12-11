import { Library, Plus, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import FilterChip from '../../components/ui/FilterChip.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { RESOURCE_CATEGORIES, getLabel } from '../../data/schema.js'
import {
  DEFAULT_RESOURCE_QUERY,
  RESOURCE_ENTITY_FILTERS,
  RESOURCE_SORT_OPTIONS,
  countResourcesByCategory,
  filterResources,
  hasActiveResourceFilters,
  parseResourceQuery,
  resourceHref,
  sortResources,
  toResourceSearchParams,
} from '../../selectors/resources.js'
import { entityOptions, recordsByIds, taxonomyHref } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import ResourceFormModal from './ResourceFormModal.jsx'
import { t } from '../../i18n/index.js'

const ALL_LABEL_KEYS = { industry: 'resources.allIndustries', company: 'resources.allCompanies', role: 'resources.allRoles' }

/**
 * Resource Directory (V0.4 F02, FR-RD-01–07): category tabs, keyword search,
 * tag and linked-entity filters; URLs open in a new tab.
 */
export default function ResourcesPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new
  const [deleting, setDeleting] = useState(null)

  const query = parseResourceQuery(searchParams)
  const all = workspace.resources
  const rows = sortResources(filterResources(all, query), query.sort)
  const categoryCounts = useMemo(() => countResourcesByCategory(all), [all])
  const filtered = hasActiveResourceFilters(query)

  const updateQuery = (changes) => setSearchParams(toResourceSearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () =>
    setSearchParams(toResourceSearchParams({ ...DEFAULT_RESOURCE_QUERY, sort: query.sort }), { replace: true })

  const activeTab = query.category || 'all'
  const tabs = [
    { key: 'all', label: t('common.all'), count: all.length },
    ...RESOURCE_CATEGORIES.map((c) => ({ key: c.value, label: c.label, count: categoryCounts[c.value] })),
  ]

  // An entity filter whose record was deleted still shows, labelled "(deleted)", so it can be cleared.
  const entityFilters = RESOURCE_ENTITY_FILTERS.map((filter) => {
    const options = entityOptions(workspace, filter.collection)
    const value = query[filter.param]
    if (value && !options.some((o) => o.value === value)) options.push({ value, label: t('resources.removedEntity') })
    return { ...filter, options, value }
  }).filter((filter) => filter.options.length > 0)

  const linkedEntities = (r) =>
    RESOURCE_ENTITY_FILTERS.flatMap(({ collection, field }) =>
      recordsByIds(workspace, collection, r[field]).map((entity) => ({ collection, entity })),
    )

  const columns = [
    {
      key: 'name',
      header: t('fields.resources.name'),
      primary: true,
      render: (r) => (
        <Link className="record-link" to={resourceHref(r.id)}>
          {r.name}
        </Link>
      ),
    },
    { key: 'category', header: t('fields.resources.category'), render: (r) => getLabel(RESOURCE_CATEGORIES, r.category) },
    { key: 'url', header: t('fields.resources.url'), render: (r) => <ExternalLink href={r.url} className="resource-url" /> },
    {
      key: 'links',
      header: t('resources.columns.links'),
      render: (r) => {
        const linked = linkedEntities(r)
        if (!linked.length) return <span className="text-muted">—</span>
        return (
          <ul className="tag-list" aria-label={t('resources.linksFor', { name: r.name })}>
            {linked.slice(0, 3).map(({ collection, entity }) => (
              <li key={entity.id}>
                <Link className="tag tag--link" to={taxonomyHref(collection, entity.id)}>
                  {entity.name}
                </Link>
              </li>
            ))}
            {linked.length > 3 && <li className="tag tag--more">{`+${linked.length - 3}`}</li>}
          </ul>
        )
      },
    },
    {
      key: 'tags',
      header: t('fields.common.tags'),
      render: (r) =>
        r.tags.length ? (
          <ul className="tag-list" aria-label={t('resources.tagsFor', { name: r.name })}>
            {r.tags.slice(0, 3).map((tag) => (
              <li key={tag}>
                <button type="button" className="tag tag--link" onClick={() => updateQuery({ tag })} aria-label={t('resources.showWithTag', { tag })}>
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
          onView={() => navigate(resourceHref(r.id))}
          onEdit={() => setFormRecord(r)}
          onDelete={() => setDeleting(r)}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title={t('resources.title')}
        description={t('resources.description')}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
            {t('resources.add')}
          </Button>
        }
      />

      <Tabs
        tabs={tabs}
        activeKey={activeTab}
        idPrefix="resource-categories"
        label={t('resources.categories')}
        onChange={(key) => updateQuery({ category: key === 'all' ? '' : key })}
      />

      <div role="tabpanel" id="resource-categories-panel" aria-labelledby={`resource-categories-tab-${activeTab}`} className="list-panel">
        <div className="toolbar">
          <SearchInput
            label={t('resources.searchLabel')}
            placeholder={t('resources.searchPlaceholder')}
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          {entityFilters.map(({ param, options, value }) => (
            <FilterSelect
              key={param}
              label={t(`resources.filterBy.${param}`)}
              allLabel={t(ALL_LABEL_KEYS[param])}
              options={options}
              value={value}
              onChange={(id) => updateQuery({ [param]: id })}
            />
          ))}
          <FilterSelect
            label={t('resources.sortBy')}
            allLabel={null}
            options={RESOURCE_SORT_OPTIONS}
            value={query.sort}
            onChange={(sort) => updateQuery({ sort })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            {query.tag && (
              <FilterChip
                label={t('resources.chip', { label: t('resources.filterBy.tag'), value: query.tag })}
                onRemove={() => updateQuery({ tag: '' })}
              />
            )}
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.resources', { count: rows.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t('resources.caption')}
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={Library}
                title={t('resources.emptyTitle')}
                description={t('resources.emptyText')}
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    {t('resources.add')}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t('resources.noMatchTitle')}
                description={t('listPage.noMatchText')}
                action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && <ResourceFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="resources"
        record={deleting}
        recordLabel={deleting?.name}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
