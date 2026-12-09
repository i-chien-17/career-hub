import { AlertTriangle, BookOpen, Briefcase, CalendarClock, Gauge, Plus, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { KNOWLEDGE_CATEGORIES, OPPORTUNITY_STATUSES, STATUS_TONES, getLabel } from '../../data/schema.js'
import {
  DASHBOARD_LIST_SIZE,
  UPCOMING_WINDOW_DAYS,
  getApplicationSnapshot,
  getDashboardMetrics,
  getOverdueOpportunities,
  getRecentExperiences,
  getRecentKnowledge,
  getUpcomingDeadlines,
} from '../../selectors/dashboard.js'
import { getTopPriorities, weightsOf } from '../../selectors/evaluation.js'
import { formatPeriod } from '../../selectors/experience.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { describeDeadline, formatShortDate, formatTimestamp, pluralize } from '../../utils/format.js'
import EventFormModal from '../calendar/EventFormModal.jsx'
import InternshipFormModal from '../experience/InternshipFormModal.jsx'
import ProjectFormModal from '../experience/ProjectFormModal.jsx'
import ReviewFormModal from '../experience/ReviewFormModal.jsx'
import KnowledgeFormModal from '../knowledge/KnowledgeFormModal.jsx'
import OpportunityFormModal from '../opportunities/OpportunityFormModal.jsx'
import DashboardList from './DashboardList.jsx'
import QuickAdd from './QuickAdd.jsx'

const FORMS = {
  opportunity: OpportunityFormModal,
  knowledge: KnowledgeFormModal,
  internship: InternshipFormModal,
  project: ProjectFormModal,
  review: ReviewFormModal,
  event: EventFormModal,
}

function greeting(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

const opportunityBadge = (status) => (
  <StatusBadge label={getLabel(OPPORTUNITY_STATUSES, status)} tone={STATUS_TONES.opportunity[status]} />
)

/** Dashboard (03 §3.1, 02 §B13). Every value is computed from the workspace on render. */
export default function DashboardPage() {
  const { active, workspace } = useWorkspace()
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [adding, setAdding] = useState(null)
  // Greeting is chosen once when the page opens.
  const [title] = useState(() => greeting(new Date().getHours()))

  const today = getLocalToday()
  const metrics = getDashboardMetrics(workspace, today)
  const upcoming = getUpcomingDeadlines(workspace, today)
  const overdue = getOverdueOpportunities(workspace.opportunities, today)
  const snapshot = getApplicationSnapshot(workspace.opportunities)
  const recentKnowledge = getRecentKnowledge(workspace.knowledgeItems)
  const recentExperiences = getRecentExperiences(workspace.internships, workspace.projects)
  const priorities = getTopPriorities(workspace.opportunities, weightsOf(workspace), DASHBOARD_LIST_SIZE)

  const AddForm = adding ? FORMS[adding] : null
  const addButton = (kind, label) => (
    <Button size="sm" icon={Plus} onClick={() => setAdding(kind)}>
      {label}
    </Button>
  )

  return (
    <>
      <PageHeader
        title={title}
        description={
          active === 'demo'
            ? 'You are exploring sample data. Changes here never affect your Personal workspace.'
            : 'Your applications, deadlines, and career records at a glance. Data stays in this browser.'
        }
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setQuickAddOpen(true)}>
            Quick Add
          </Button>
        }
      />

      <div className="stat-grid">
        <StatCard label="Saved Opportunities" value={metrics.savedOpportunities} icon={Briefcase} to="/opportunities" hint="All tracked opportunities" />
        <StatCard
          label="Active Applications"
          value={metrics.activeApplications}
          icon={Send}
          to="/opportunities?group=active"
          hint="Preparing, applied, or interviewing"
        />
        <StatCard
          label="Upcoming Deadlines"
          value={metrics.upcomingDeadlines}
          icon={CalendarClock}
          to="/calendar"
          hint={`Next ${UPCOMING_WINDOW_DAYS} days`}
          tone="accent"
        />
        <StatCard label="Knowledge Items" value={metrics.knowledgeItems} icon={BookOpen} to="/knowledge" hint="Saved articles and notes" />
      </div>

      {overdue.length > 0 && (
        <DashboardList
          title="Overdue"
          headerExtra={<span className="dashboard-count">{overdue.length}</span>}
          tone="danger"
          viewAllTo="/opportunities?deadline=expired&group=open"
          viewAllLabel={`View all ${overdue.length}`}
          rows={overdue.slice(0, DASHBOARD_LIST_SIZE).map((o) => ({
            key: o.id,
            to: `/opportunities/${o.id}`,
            primary: `${o.company} · ${o.position}`,
            secondary: (
              <span className="overdue-label">
                <AlertTriangle size={13} aria-hidden="true" />
                Overdue · deadline {formatShortDate(o.deadline)} ({describeDeadline(o.deadline, today).label.toLowerCase()})
              </span>
            ),
            aside: opportunityBadge(o.status),
          }))}
        />
      )}

      <div className="dashboard-columns">
        <DashboardList
          title="Top Priorities"
          viewAllTo="/opportunities?group=open&sort=score"
          viewAllLabel={priorities.total > DASHBOARD_LIST_SIZE ? `View all ${priorities.total}` : 'View all'}
          rows={priorities.items.map(({ opportunity: o, score }) => {
            const hint = o.deadline ? describeDeadline(o.deadline, today) : null
            return {
              key: o.id,
              to: `/opportunities/${o.id}`,
              primary: `${o.company} · ${o.position}`,
              // Score (priority) and deadline (urgency) are shown side by side, never combined.
              secondary: hint ? (
                <>
                  Deadline {formatShortDate(o.deadline)} · <span className={`deadline-hint--${hint.tone}`}>{hint.label}</span>
                </>
              ) : (
                'No deadline'
              ),
              aside: <ScoreBadge score={score} size="sm" />,
            }
          })}
          footer={
            priorities.notEvaluated > 0 && (
              <p className="text-muted">
                {pluralize(priorities.notEvaluated, 'open opportunity is', 'open opportunities are')} not evaluated yet.{' '}
                <Link to="/opportunities?group=open">Review them</Link>
              </p>
            )
          }
          empty={
            <EmptyState
              compact
              icon={Gauge}
              title="No evaluated opportunities"
              description="Rate an open opportunity on five dimensions to see your top priorities here."
              action={
                <Link className="btn btn--secondary btn--sm" to="/opportunities?group=open">
                  Go to Opportunities
                </Link>
              }
            />
          }
        />

        <DashboardList
          title="Upcoming Deadlines"
          viewAllTo="/calendar"
          viewAllLabel="Open calendar"
          rows={upcoming.slice(0, DASHBOARD_LIST_SIZE).map((item) => {
            const hint = describeDeadline(item.date, today)
            return {
              key: item.key,
              to:
                item.source === 'opportunity'
                  ? `/opportunities/${item.opportunityId}`
                  : item.source === 'registration'
                    ? `/events/${item.eventId}`
                    : `/calendar?month=${item.date.slice(0, 7)}&event=${item.eventId}`,
              primary: item.title,
              secondary: (
                <>
                  {formatShortDate(item.date)} · <span className={`deadline-hint--${hint.tone}`}>{hint.label}</span>
                </>
              ),
              aside:
                item.source === 'opportunity' ? (
                  opportunityBadge(item.status)
                ) : item.source === 'registration' ? (
                  <StatusBadge label="Registration" tone="primary" />
                ) : (
                  <StatusBadge label="Calendar event" tone="info" />
                ),
            }
          })}
          empty={
            <EmptyState
              compact
              icon={CalendarClock}
              title={`No deadlines in the next ${UPCOMING_WINDOW_DAYS} days`}
              description="Deadlines from opportunities, deadline events, and event registrations appear here."
              action={addButton('event', 'Add Event')}
            />
          }
        />

        <DashboardList
          title="Application Snapshot"
          viewAllTo="/opportunities?group=active"
          rows={snapshot.map((o) => ({
            key: o.id,
            to: `/opportunities/${o.id}`,
            primary: o.company,
            secondary: `${o.position} · updated ${formatTimestamp(o.updatedAt)}`,
            aside: opportunityBadge(o.status),
          }))}
          empty={
            <EmptyState
              compact
              icon={Send}
              title="No active applications"
              description="Opportunities you are preparing, applied to, or interviewing for appear here."
              action={addButton('opportunity', 'Add Opportunity')}
            />
          }
        />

        <DashboardList
          title="Recent Knowledge"
          viewAllTo="/knowledge"
          rows={recentKnowledge.map((k) => ({
            key: k.id,
            to: `/knowledge/${k.id}`,
            primary: k.title,
            secondary: `${getLabel(KNOWLEDGE_CATEGORIES, k.category)} · added ${formatTimestamp(k.createdAt)}`,
          }))}
          empty={
            <EmptyState
              compact
              icon={BookOpen}
              title="No knowledge saved yet"
              description="Save articles, research, and notes for your career."
              action={addButton('knowledge', 'Add Knowledge')}
            />
          }
        />

        <DashboardList
          title="Recent Experiences"
          viewAllTo="/experience"
          rows={recentExperiences.map(({ kind, record, title }) => ({
            key: `${kind}:${record.id}`,
            to: kind === 'internship' ? `/experience?internship=${record.id}` : `/experience?tab=projects&project=${record.id}`,
            primary: title,
            secondary: [
              kind === 'internship' ? 'Internship' : 'Project',
              formatPeriod(record.startDate, record.endDate, { openEndLabel: kind === 'internship' ? 'Present' : null }),
            ]
              .filter(Boolean)
              .join(' · '),
          }))}
          empty={
            <EmptyState
              compact
              icon={Briefcase}
              title="No experiences yet"
              description="Record internships and projects to reuse in applications."
              action={
                <div className="empty-state-actions">
                  {addButton('internship', 'Add Internship')}
                  {addButton('project', 'Add Project')}
                </div>
              }
            />
          }
        />
      </div>

      {/* QuickAdd comes before the forms so it closes (and restores focus) before a form opens. */}
      <QuickAdd
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onChoose={(kind) => {
          setQuickAddOpen(false)
          setAdding(kind)
        }}
      />
      {AddForm && <AddForm record={null} onClose={() => setAdding(null)} />}
    </>
  )
}
