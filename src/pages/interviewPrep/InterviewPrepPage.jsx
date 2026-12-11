import { ClipboardCheck, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { INTERVIEW_PREP_STATUSES, STATUS_TONES, getLabel } from '../../data/schema.js'
import {
  DEFAULT_PREP_QUERY,
  PREP_SORT_OPTIONS,
  countPrepStatuses,
  filterPreps,
  hasActivePrepFilters,
  parsePrepQuery,
  prepHref,
  prepProgress,
  prepSubtitle,
  sortPreps,
  toPrepSearchParams,
} from '../../selectors/interviewPrep.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import InterviewPrepFormModal from './InterviewPrepFormModal.jsx'
import { t } from '../../i18n/index.js'

const dash = <span className="text-muted">—</span>

/** Interview preparations (V0.4 FR-IP-02): search, status filter, sorting. */
export default function InterviewPrepPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const query = parsePrepQuery(searchParams)
  const all = workspace.interviewPreparations
  const rows = sortPreps(filterPreps(workspace, all, query), query.sort)
  const counts = countPrepStatuses(all)
  const filtered = hasActivePrepFilters(query)

  const updateQuery = (changes) => setSearchParams(toPrepSearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () => setSearchParams(toPrepSearchParams({ ...DEFAULT_PREP_QUERY, sort: query.sort }), { replace: true })

  const columns = [
    {
      key: 'title',
      header: t('fields.interviewPreparations.title'),
      primary: true,
      render: (p) => (
        <Link className="record-link" to={prepHref(p.id)}>
          {p.title}
        </Link>
      ),
    },
    { key: 'for', header: t('interviewPrep.columns.for'), render: (p) => prepSubtitle(workspace, p) || dash },
    {
      key: 'status',
      header: t('fields.common.status'),
      render: (p) => <StatusBadge label={getLabel(INTERVIEW_PREP_STATUSES, p.status)} tone={STATUS_TONES.interviewPrep[p.status]} />,
    },
    {
      key: 'progress',
      header: t('interviewPrep.columns.progress'),
      render: (p) => {
        const progress = prepProgress(p)
        return t('interviewPrep.progressSummary', progress)
      },
    },
    { key: 'updated', header: t('interviewPrep.columns.updated'), render: (p) => formatTimestamp(p.updatedAt) },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (p) => <RowActions recordLabel={p.title} onView={() => navigate(prepHref(p.id))} onDelete={() => setDeleting(p)} />,
    },
  ]

  const addButton = (
    <Button variant="primary" icon={Plus} onClick={() => setFormOpen(true)}>
      {t('interviewPrep.add')}
    </Button>
  )

  return (
    <>
      <PageHeader title={t('interviewPrep.title')} description={t('interviewPrep.description')} actions={addButton} />

      <div className="list-panel">
        <div className="toolbar">
          <SearchInput
            label={t('interviewPrep.searchLabel')}
            placeholder={t('interviewPrep.searchPlaceholder')}
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label={t('interviewPrep.statusFilter')}
            allLabel={t('interviewPrep.allStatuses', { count: all.length })}
            options={INTERVIEW_PREP_STATUSES.map((s) => ({ value: s.value, label: t('interviewPrep.statusOption', { label: s.label, count: counts[s.value] }) }))}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
          <FilterSelect label={t('interviewPrep.sortBy')} allLabel={null} options={PREP_SORT_OPTIONS} value={query.sort} onChange={(sort) => updateQuery({ sort })} />
        </div>

        {filtered && (
          <div className="list-meta">
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.interviewPreparations', { count: rows.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        <RecordList
          columns={columns}
          rows={rows}
          caption={t('interviewPrep.caption')}
          emptyState={
            all.length === 0 ? (
              <EmptyState icon={ClipboardCheck} title={t('interviewPrep.emptyTitle')} description={t('interviewPrep.emptyText')} action={addButton} />
            ) : (
              <EmptyState
                icon={SearchX}
                title={t('interviewPrep.noMatchTitle')}
                description={t('listPage.noMatchText')}
                action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
              />
            )
          }
        />
      </div>

      {formOpen && <InterviewPrepFormModal record={null} onSaved={(saved) => navigate(prepHref(saved.id))} onClose={() => setFormOpen(false)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="interviewPreparations"
        record={deleting}
        recordLabel={deleting?.title}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
