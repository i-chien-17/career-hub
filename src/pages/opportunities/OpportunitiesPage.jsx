import { Briefcase, Plus, SearchX, Sparkles } from 'lucide-react'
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
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_STATUSES,
  QUICK_TAB_GROUPS,
  STATUS_GROUPS,
  STATUS_TONES,
  getLabel,
  isTerminalStatus,
} from '../../data/schema.js'
import { computePriorityScore, weightsOf } from '../../selectors/evaluation.js'
import {
  DEADLINE_FILTERS,
  DEFAULT_QUERY,
  SORT_OPTIONS,
  countByGroup,
  filterOpportunities,
  hasActiveFilters,
  opportunityLabel,
  parseOpportunityQuery,
  sortOpportunities,
  toOpportunitySearchParams,
} from '../../selectors/opportunities.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { describeDeadline, formatDate, formatTimestamp } from '../../utils/format.js'
import OpportunityFormModal from './OpportunityFormModal.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'
import { t } from '../../i18n/index.js'

/** Groups that are not quick tabs appear as a removable chip (03 §3.2). */
const CHIP_GROUPS = Object.keys(STATUS_GROUPS).filter((key) => !QUICK_TAB_GROUPS.includes(key))

export default function OpportunitiesPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new, object: edit
  const [aiImporting, setAiImporting] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const query = parseOpportunityQuery(searchParams)
  const today = getLocalToday()
  const all = workspace.opportunities

  const weights = weightsOf(workspace)
  const rows = sortOpportunities(filterOpportunities(all, query, today), query.sort, weights)
  const groupCounts = useMemo(() => countByGroup(all, QUICK_TAB_GROUPS), [all])

  const updateQuery = (changes) => {
    setSearchParams(toOpportunitySearchParams({ ...query, ...changes }), { replace: true })
  }

  const activeTab = QUICK_TAB_GROUPS.includes(query.group) ? query.group : 'all'
  const tabs = [
    { key: 'all', label: t('common.all'), count: all.length },
    ...QUICK_TAB_GROUPS.map((key) => ({ key, label: STATUS_GROUPS[key].label, count: groupCounts[key] })),
  ]
  const chipGroup = CHIP_GROUPS.includes(query.group) ? query.group : null

  const columns = [
    {
      key: 'company',
      header: t('fields.common.company'),
      primary: true,
      render: (o) => (
        <Link className="record-link" to={`/opportunities/${o.id}`}>
          {o.company}
        </Link>
      ),
    },
    { key: 'position', header: t('fields.common.position') },
    { key: 'category', header: t('fields.common.category'), render: (o) => getLabel(OPPORTUNITY_CATEGORIES, o.category) },
    {
      key: 'status',
      header: t('fields.common.status'),
      render: (o) => (
        <StatusBadge label={getLabel(OPPORTUNITY_STATUSES, o.status)} tone={STATUS_TONES.opportunity[o.status]} />
      ),
    },
    // Score and deadline stay separate columns: priority is not urgency (04 §3.1).
    { key: 'score', header: t('opportunities.columns.score'), render: (o) => <ScoreBadge score={computePriorityScore(o, weights)} size="sm" /> },
    { key: 'deadline', header: t('fields.opportunities.deadline'), render: (o) => <DeadlineCell opportunity={o} today={today} /> },
    { key: 'updatedAt', header: t('listPage.columns.lastUpdated'), render: (o) => formatTimestamp(o.updatedAt) },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (o) => (
        <RowActions
          recordLabel={opportunityLabel(o)}
          onView={() => navigate(`/opportunities/${o.id}`)}
          onEdit={() => setFormRecord(o)}
          onDelete={() => setDeleting(o)}
        />
      ),
    },
  ]

  const filtered = hasActiveFilters(query)
  const clearFilters = () => setSearchParams(toOpportunitySearchParams({ ...DEFAULT_QUERY, sort: query.sort }), { replace: true })

  return (
    <>
      <PageHeader
        title={t('opportunities.title')}
        description={t('opportunities.description')}
        actions={
          <>
            <Button icon={Sparkles} onClick={() => setAiImporting(true)}>
              {t('aiImport.open')}
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
              {t('opportunities.add')}
            </Button>
          </>
        }
      />

      <TipBanner id={TIP_IDS.evaluation} title={t('opportunities.tipTitle')} learnMoreTo="/help#evaluation">
        {t('opportunities.tipBody')}
      </TipBanner>

      <Tabs
        tabs={tabs}
        activeKey={activeTab}
        idPrefix="opportunity-groups"
        label={t('opportunities.statusGroups')}
        onChange={(key) => updateQuery({ group: key === 'all' ? '' : key })}
      />

      <div
        role="tabpanel"
        id="opportunity-groups-panel"
        aria-labelledby={`opportunity-groups-tab-${activeTab}`}
        className="list-panel"
      >
        <div className="toolbar">
          <SearchInput
            label={t('opportunities.searchLabel')}
            placeholder={t('opportunities.searchPlaceholder')}
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label={t('fields.common.category')}
            allLabel={t('opportunities.allCategories')}
            options={OPPORTUNITY_CATEGORIES}
            value={query.category}
            onChange={(category) => updateQuery({ category })}
          />
          <FilterSelect
            label={t('fields.common.status')}
            allLabel={t('opportunities.allStatuses')}
            options={OPPORTUNITY_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
          <FilterSelect
            label={t('fields.opportunities.deadline')}
            allLabel={t('opportunities.allDeadlines')}
            options={DEADLINE_FILTERS}
            value={query.deadline}
            onChange={(deadline) => updateQuery({ deadline })}
          />
          <FilterSelect
            label={t('opportunities.sortBy')}
            allLabel={null}
            options={SORT_OPTIONS}
            value={query.sort}
            onChange={(sort) => updateQuery({ sort })}
          />
        </div>

        {(chipGroup || filtered) && (
          <div className="list-meta">
            {chipGroup && <FilterChip label={STATUS_GROUPS[chipGroup].label} onRemove={() => updateQuery({ group: '' })} />}
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.opportunities', { count: rows.length }), total: all.length })}
            </p>
            {filtered && (
              <Button size="sm" variant="ghost" onClick={clearFilters}>
                {t('listPage.clearFilters')}
              </Button>
            )}
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t('opportunities.title')}
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title={t('opportunities.emptyTitle')}
                description={t('opportunities.emptyText')}
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    {t('opportunities.add')}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t('opportunities.noMatchTitle')}
                description={t('listPage.noMatchText')}
                action={
                  <Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>
                }
              />
            )
          }
        />
      </div>

      {formRecord !== undefined && (
        <OpportunityFormModal
          record={formRecord}
          onClose={() => setFormRecord(undefined)}
        />
      )}

      {aiImporting && <AiImportFlow initialType="opportunities" onClose={() => setAiImporting(false)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="opportunities"
        record={deleting}
        recordLabel={deleting ? opportunityLabel(deleting) : ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}

function DeadlineCell({ opportunity, today }) {
  if (!opportunity.deadline) {
    return (
      <span className="text-muted" aria-label={t('common.none')}>
        —
      </span>
    )
  }
  const hint = isTerminalStatus(opportunity.status) ? null : describeDeadline(opportunity.deadline, today)
  return (
    <span className="deadline">
      <span>{formatDate(opportunity.deadline)}</span>
      {hint && <span className={`deadline-hint deadline-hint--${hint.tone}`}>{hint.label}</span>}
    </span>
  )
}
