import { ArrowLeft, CalendarDays, FileSearch, Milestone, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import LinkedRecords from '../../components/workspace/LinkedRecords.jsx'
import {
  actionCounts,
  goalMilestones,
  goalProgress,
  inboxItemLabel,
  linkableInboxItems,
  linkedInboxItems,
  milestoneActions,
} from '../../selectors/roadmap.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate, formatTimestamp } from '../../utils/format.js'
import ActionItem from './ActionItem.jsx'
import BackwardPlan from './BackwardPlan.jsx'
import GoalProgress from './GoalProgress.jsx'
import MoveButtons from './MoveButtons.jsx'
import RoadmapFormModal from './RoadmapFormModal.jsx'
import RoadmapStatusSelect from './RoadmapStatusSelect.jsx'
import AiPromptButton from '../aiPrompt/AiPromptButton.jsx'
import { t } from '../../i18n/index.js'

const VIEWS = ['plan', 'backward']
const SMART = ['specific', 'measurable', 'achievable', 'relevant']

/**
 * Goal details (V0.3 §3.3): milestones and their actions (add, edit, delete,
 * reorder, status), progress, and optional links to Career Inbox items.
 * V0.4: SMART fields, a Backward view (FR-RM-03), and richer actions.
 */
export default function GoalDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  // { collection, record?, parentId? } while a form is open.
  const [form, setForm] = useState(null)
  // { collection, record } while a delete confirmation is open.
  const [deleting, setDeleting] = useState(null)
  const [view, setView] = useState('plan')

  const goal = workspace.roadmapGoals.find((g) => g.id === id)

  if (!goal) {
    return (
      <>
        <PageHeader title={t('roadmap.detail.title')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('roadmap.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to="/roadmap">
                {t('roadmap.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const milestones = goalMilestones(workspace, goal.id)
  const linked = linkedInboxItems(workspace, goal)
  const linkable = linkableInboxItems(workspace, goal)
  const toOptions = (items) => items.map((item) => ({ value: item.id, label: inboxItemLabel(item) }))

  const setInboxLinks = (ids, message) => {
    const result = updateRecord('roadmapGoals', goal.id, { linkedInboxItemIds: ids })
    if (result.ok) {
      showToast({ message })
      return true
    }
    if (result.notFound) showToast({ type: 'error', message: t('roadmap.gone') })
    return false
  }

  const addMilestoneButton = (
    <Button icon={Plus} onClick={() => setForm({ collection: 'roadmapMilestones', parentId: goal.id })}>
      {t('roadmap.addMilestone')}
    </Button>
  )

  return (
    <>
      <Link className="back-link" to="/roadmap">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('roadmap.title')}
      </Link>

      <PageHeader
        title={goal.title}
        description={goal.description}
        actions={
          <>
            <AiPromptButton templateId="roadmapPlanning" collection="roadmapGoals" recordId={goal.id} />
            <Button icon={Pencil} onClick={() => setForm({ collection: 'roadmapGoals', record: goal })}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting({ collection: 'roadmapGoals', record: goal })}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="detail-summary">
        <RoadmapStatusSelect collection="roadmapGoals" record={goal} />
        {goal.targetDate && (
          <span className="goal-meta-item">
            <CalendarDays size={16} aria-hidden="true" />
            {t('roadmap.targetOn', { date: formatDate(goal.targetDate) })}
          </span>
        )}
      </div>

      <div className="detail-layout goal-layout">
        <section className="card detail-section" aria-labelledby="goal-progress">
          <h2 id="goal-progress" className="section-title">
            {t('roadmap.progress')}
          </h2>
          <GoalProgress title={goal.title} progress={goalProgress(workspace, goal.id)} />
          {goal.notes && (
            <DetailList items={[{ label: t('fields.roadmapGoals.notes'), value: goal.notes, wide: true }]} />
          )}
        </section>

        <section className="card detail-section" aria-labelledby="goal-smart">
          <div className="section-heading-row">
            <h2 id="goal-smart" className="section-title">
              {t('roadmap.form.smartSection')}
            </h2>
            <Button size="sm" icon={Pencil} onClick={() => setForm({ collection: 'roadmapGoals', record: goal })}>
              {t('common.edit')}
            </Button>
          </div>
          {SMART.some((field) => goal[field]) ? (
            <DetailList
              items={[
                ...SMART.map((field) => ({ label: t(`fields.roadmapGoals.${field}`), value: goal[field], wide: true })),
                { label: t('roadmap.smartTimeBound'), value: goal.targetDate ? formatDate(goal.targetDate) : null, wide: true },
              ]}
            />
          ) : (
            <p className="text-muted">{t('roadmap.smartEmpty')}</p>
          )}
        </section>

        <section className="card detail-section" aria-labelledby="goal-milestones">
          <div className="section-heading-row">
            <h2 id="goal-milestones" className="section-title">
              {t('roadmap.milestones.title')}
            </h2>
            {milestones.length > 0 && addMilestoneButton}
          </div>
          {milestones.length > 0 && (
            <Tabs
              tabs={VIEWS.map((key) => ({ key, label: t(`roadmap.views.${key}`) }))}
              activeKey={view}
              onChange={setView}
              idPrefix="goal-view"
              label={t('roadmap.views.label')}
            />
          )}
          {milestones.length === 0 ? (
            <EmptyState compact icon={Milestone} title={t('roadmap.noMilestones')} description={t('roadmap.milestones.emptyText')} action={addMilestoneButton} />
          ) : view === 'backward' ? (
            <div role="tabpanel" id="goal-view-panel" aria-labelledby="goal-view-tab-backward">
              <BackwardPlan workspace={workspace} goal={goal} />
            </div>
          ) : (
            <div role="tabpanel" id="goal-view-panel" aria-labelledby="goal-view-tab-plan">
              <p className="section-description milestone-hint">{t('roadmap.milestones.completeHint')}</p>
              <ol className="milestone-list">
                {milestones.map((milestone, index) => (
                  <MilestoneItem
                    key={milestone.id}
                    milestone={milestone}
                    isFirst={index === 0}
                    isLast={index === milestones.length - 1}
                    workspace={workspace}
                    onForm={setForm}
                    onDelete={setDeleting}
                  />
                ))}
              </ol>
            </div>
          )}
        </section>

        <LinkedRecords
          className="card detail-section"
          title={t('roadmap.inbox.title')}
          items={linked.map((item) => ({
            key: item.id,
            href: item.archivedAt ? '/inbox?view=archived' : '/inbox',
            label: inboxItemLabel(item),
            meta: item.archivedAt ? t('roadmap.inbox.groupArchived') : null,
          }))}
          groups={[
            { group: t('roadmap.inbox.groupOpen'), options: toOptions(linkable.open) },
            { group: t('roadmap.inbox.groupArchived'), options: toOptions(linkable.archived) },
          ]}
          addLabel={t('roadmap.inbox.add')}
          selectLabel={t('roadmap.inbox.select')}
          emptyText={t('roadmap.inbox.empty')}
          noOptionsText={t('roadmap.inbox.noOptions')}
          onAdd={(itemId) => setInboxLinks([...goal.linkedInboxItemIds, itemId], t('roadmap.inbox.linked'))}
          onRemove={(itemId) =>
            setInboxLinks(
              goal.linkedInboxItemIds.filter((linkedId) => linkedId !== itemId),
              t('roadmap.inbox.unlinked'),
            )
          }
        />
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(goal.createdAt), updated: formatTimestamp(goal.updatedAt) })}
      </p>

      {form && (
        <RoadmapFormModal
          collection={form.collection}
          record={form.record ?? null}
          parentId={form.parentId}
          onClose={() => setForm(null)}
        />
      )}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection={deleting?.collection ?? 'roadmapGoals'}
        record={deleting?.record}
        recordLabel={deleting?.record.title}
        onCancel={() => setDeleting(null)}
        onDeleted={() => {
          const deletedGoal = deleting?.collection === 'roadmapGoals'
          setDeleting(null)
          if (deletedGoal) navigate('/roadmap', { replace: true })
        }}
      />
    </>
  )
}

function MilestoneItem({ milestone, isFirst, isLast, workspace, onForm, onDelete }) {
  const actions = milestoneActions(workspace, milestone.id)
  const counts = actionCounts(workspace, milestone.id)
  const headingId = `milestone-${milestone.id}`

  return (
    <li className="milestone-item" aria-labelledby={headingId}>
      <div className="milestone-header">
        <MoveButtons collection="roadmapMilestones" record={milestone} isFirst={isFirst} isLast={isLast} />
        <div className="milestone-main">
          <h3 id={headingId} className="milestone-title">
            {milestone.title}
          </h3>
          <div className="roadmap-meta">
            <RoadmapStatusSelect collection="roadmapMilestones" record={milestone} />
            {milestone.targetDate && <span>{t('roadmap.targetOn', { date: formatDate(milestone.targetDate) })}</span>}
            {counts.total > 0 && (
              <span className="text-muted">{t('roadmap.actionsDone', { completed: counts.completed, count: counts.total })}</span>
            )}
          </div>
          {milestone.description && <p className="roadmap-description">{milestone.description}</p>}
        </div>
        <RowActions
          recordLabel={milestone.title}
          onEdit={() => onForm({ collection: 'roadmapMilestones', record: milestone })}
          onDelete={() => onDelete({ collection: 'roadmapMilestones', record: milestone })}
        />
      </div>

      <div className="action-block">
        {actions.length === 0 ? (
          <p className="text-muted action-empty">{t('roadmap.milestones.noActions')}</p>
        ) : (
          <ol className="action-list" aria-label={t('roadmap.milestones.actionsTitle', { title: milestone.title })}>
            {actions.map((action, index) => (
              <ActionItem
                key={action.id}
                action={action}
                isFirst={index === 0}
                isLast={index === actions.length - 1}
                onEdit={() => onForm({ collection: 'roadmapActions', record: action })}
                onDelete={() => onDelete({ collection: 'roadmapActions', record: action })}
              />
            ))}
          </ol>
        )}
        <Button
          size="sm"
          variant="ghost"
          icon={Plus}
          onClick={() => onForm({ collection: 'roadmapActions', parentId: milestone.id })}
          aria-label={t('roadmap.addActionTo', { title: milestone.title })}
        >
          {t('roadmap.addAction')}
        </Button>
      </div>
    </li>
  )
}
