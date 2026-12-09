import { Briefcase, Plus, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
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
import { describeDeadline, formatDate, formatTimestamp, pluralize } from '../../utils/format.js'
import OpportunityFormModal from './OpportunityFormModal.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'

/** Groups that are not quick tabs appear as a removable chip (03 §3.2). */
const CHIP_GROUPS = Object.keys(STATUS_GROUPS).filter((key) => !QUICK_TAB_GROUPS.includes(key))

export default function OpportunitiesPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new, object: edit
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
    { key: 'all', label: 'All', count: all.length },
    ...QUICK_TAB_GROUPS.map((key) => ({ key, label: STATUS_GROUPS[key].label, count: groupCounts[key] })),
  ]
  const chipGroup = CHIP_GROUPS.includes(query.group) ? query.group : null

  const columns = [
    {
      key: 'company',
      header: 'Company',
      primary: true,
      render: (o) => (
        <Link className="record-link" to={`/opportunities/${o.id}`}>
          {o.company}
        </Link>
      ),
    },
    { key: 'position', header: 'Position' },
    { key: 'category', header: 'Category', render: (o) => getLabel(OPPORTUNITY_CATEGORIES, o.category) },
    {
      key: 'status',
      header: 'Status',
      render: (o) => (
        <StatusBadge label={getLabel(OPPORTUNITY_STATUSES, o.status)} tone={STATUS_TONES.opportunity[o.status]} />
      ),
    },
    // Score and deadline stay separate columns: priority is not urgency (04 §3.1).
    { key: 'score', header: 'Score', render: (o) => <ScoreBadge score={computePriorityScore(o, weights)} size="sm" /> },
    { key: 'deadline', header: 'Deadline', render: (o) => <DeadlineCell opportunity={o} today={today} /> },
    { key: 'updatedAt', header: 'Last updated', render: (o) => formatTimestamp(o.updatedAt) },
    {
      key: 'actions',
      header: 'Actions',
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
        title="Opportunities"
        description="Manage jobs, internships, and other career opportunities."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
            Add Opportunity
          </Button>
        }
      />

      <TipBanner id={TIP_IDS.evaluation} title="About the Priority Score" learnMoreTo="/help#evaluation">
        Rate an opportunity on five dimensions to get a score from 20 to 100. It reflects how much you want to pursue it — not
        your chance of getting an offer.
      </TipBanner>

      <Tabs
        tabs={tabs}
        activeKey={activeTab}
        idPrefix="opportunity-groups"
        label="Status groups"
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
            label="Search opportunities"
            placeholder="Search company, position, or notes…"
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label="Category"
            allLabel="All categories"
            options={OPPORTUNITY_CATEGORIES}
            value={query.category}
            onChange={(category) => updateQuery({ category })}
          />
          <FilterSelect
            label="Status"
            allLabel="All statuses"
            options={OPPORTUNITY_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
          <FilterSelect
            label="Deadline"
            allLabel="All deadlines"
            options={DEADLINE_FILTERS}
            value={query.deadline}
            onChange={(deadline) => updateQuery({ deadline })}
          />
          <FilterSelect
            label="Sort by"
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
              Showing {pluralize(rows.length, 'opportunity', 'opportunities')} of {all.length}
            </p>
            {filtered && (
              <Button size="sm" variant="ghost" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption="Opportunities"
          emptyState={
            all.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No opportunities yet"
                description="Add a job, internship, or program you want to track."
                action={
                  <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                    Add Opportunity
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={SearchX}
                title="No matching opportunities"
                description="Try a different search or clear the filters."
                action={
                  <Button onClick={clearFilters}>
                    Clear filters
                  </Button>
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

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="opportunities"
        record={deleting}
        recordNoun="opportunity"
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
      <span className="text-muted" aria-label="None">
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
