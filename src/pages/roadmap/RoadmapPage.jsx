import { CalendarDays, Milestone, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { ROADMAP_STATUSES } from '../../data/schema.js'
import {
  DEFAULT_ROADMAP_QUERY,
  filterGoals,
  goalActionCount,
  goalProgress,
  parseRoadmapQuery,
  sortGoals,
  toRoadmapSearchParams,
} from '../../selectors/roadmap.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate } from '../../utils/format.js'
import GoalProgress from './GoalProgress.jsx'
import RoadmapFormModal from './RoadmapFormModal.jsx'
import RoadmapStatusSelect from './RoadmapStatusSelect.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'
import { t } from '../../i18n/index.js'

/**
 * Career Roadmap goals (V0.3 §3.3). The status filter lives in the URL: ?status=
 * Goals are ordered in progress → not started → on hold → completed, then by target date.
 */
export default function RoadmapPage() {
  const { workspace } = useWorkspace()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new, object: edit
  const [deleting, setDeleting] = useState(null)

  const query = parseRoadmapQuery(searchParams)
  const all = workspace.roadmapGoals
  const goals = sortGoals(filterGoals(all, query))
  const filtered = Boolean(query.status)

  const updateQuery = (changes) => setSearchParams(toRoadmapSearchParams({ ...query, ...changes }), { replace: true })
  const clearFilters = () => setSearchParams(toRoadmapSearchParams(DEFAULT_ROADMAP_QUERY), { replace: true })

  const addButton = (
    <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
      {t('roadmap.addGoal')}
    </Button>
  )

  return (
    <>
      <PageHeader title={t('roadmap.title')} description={t('roadmap.description')} actions={addButton} />

      <TipBanner id={TIP_IDS.roadmap} title={t('roadmap.tipTitle')} learnMoreTo="/help#career-roadmap">
        {t('roadmap.tipBody')}
      </TipBanner>

      <div className="list-panel">
        <div className="toolbar">
          <FilterSelect
            label={t('fields.common.status')}
            allLabel={t('roadmap.allStatuses')}
            options={ROADMAP_STATUSES}
            value={query.status}
            onChange={(status) => updateQuery({ status })}
          />
        </div>

        {filtered && (
          <div className="list-meta">
            <p className="list-count" role="status">
              {t('listPage.showing', { shown: t('records.count.roadmapGoals', { count: goals.length }), total: all.length })}
            </p>
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          </div>
        )}

        {all.length === 0 ? (
          <div className="card">
            <EmptyState icon={Milestone} title={t('roadmap.emptyTitle')} description={t('roadmap.emptyText')} action={addButton} />
          </div>
        ) : goals.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={SearchX}
              title={t('roadmap.noMatchTitle')}
              description={t('roadmap.noMatchText')}
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  {t('listPage.clearFilters')}
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="goal-list" aria-label={t('roadmap.caption')}>
            {goals.map((goal) => (
              <li key={goal.id} className="card goal-card">
                <div className="goal-card-header">
                  <h2 className="goal-card-title">
                    <Link className="record-link" to={`/roadmap/${goal.id}`}>
                      {goal.title}
                    </Link>
                  </h2>
                  <RowActions
                    recordLabel={goal.title}
                    onEdit={() => setFormRecord(goal)}
                    onDelete={() => setDeleting(goal)}
                  />
                </div>
                {goal.description && <p className="goal-card-description">{goal.description}</p>}
                <div className="goal-card-meta">
                  <RoadmapStatusSelect collection="roadmapGoals" record={goal} />
                  {goal.targetDate && (
                    <span className="goal-meta-item">
                      <CalendarDays size={14} aria-hidden="true" />
                      {t('roadmap.targetOn', { date: formatDate(goal.targetDate) })}
                    </span>
                  )}
                  <span className="goal-meta-item text-muted">
                    {t('records.count.roadmapActions', { count: goalActionCount(workspace, goal.id) })}
                  </span>
                </div>
                <GoalProgress title={goal.title} progress={goalProgress(workspace, goal.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {formRecord !== undefined && (
        <RoadmapFormModal
          collection="roadmapGoals"
          record={formRecord}
          onSaved={(saved) => formRecord === null && saved.id && navigate(`/roadmap/${saved.id}`)}
          onClose={() => setFormRecord(undefined)}
        />
      )}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="roadmapGoals"
        record={deleting}
        recordLabel={deleting?.title}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </>
  )
}
