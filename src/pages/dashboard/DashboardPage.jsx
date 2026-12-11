import { AlertTriangle, BookOpen, Briefcase, CalendarClock, CalendarDays, ClipboardList, Coffee, Gauge, Inbox, ListChecks, Milestone, Plus, Send } from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ScoreBadge from '../../components/ui/ScoreBadge.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import {
  ENTERPRISE_EVENT_STATUSES,
  ENTERPRISE_EVENT_TYPES,
  EVENT_TYPES,
  INBOX_TYPES,
  INTERVIEW_PREP_STATUSES,
  KNOWLEDGE_CATEGORIES,
  MEETING_TYPES,
  OPPORTUNITY_STATUSES,
  STATUS_TONES,
  getLabel,
} from '../../data/schema.js'
import {
  DASHBOARD_LIST_SIZE,
  UPCOMING_WINDOW_DAYS,
  getApplicationSnapshot,
  getDashboardMetrics,
  getInboxSummary,
  getOverdueOpportunities,
  getRecentExperiences,
  getRecentKnowledge,
  getRoadmapSummary,
  getUpcomingCoffeeChats,
  getUpcomingDeadlines,
  getUpcomingEvents,
  getUpcomingInterviewPreps,
  getWeekActions,
} from '../../selectors/dashboard.js'
import { chatTitle } from '../../selectors/coffeeChats.js'
import { formatItemTime } from '../../selectors/calendar.js'
import { getTopPriorities, weightsOf } from '../../selectors/evaluation.js'
import { formatPeriod } from '../../selectors/experience.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { describeDeadline, formatDate, formatShortDate, formatTimestamp } from '../../utils/format.js'
import EventFormModal from '../calendar/EventFormModal.jsx'
import EnterpriseEventFormModal from '../events/EnterpriseEventFormModal.jsx'
import InboxItemFormModal from '../inbox/InboxItemFormModal.jsx'
import InternshipFormModal from '../experience/InternshipFormModal.jsx'
import ProjectFormModal from '../experience/ProjectFormModal.jsx'
import ReviewFormModal from '../experience/ReviewFormModal.jsx'
import KnowledgeFormModal from '../knowledge/KnowledgeFormModal.jsx'
import OpportunityFormModal from '../opportunities/OpportunityFormModal.jsx'
import DashboardList from './DashboardList.jsx'
import QuickAdd from './QuickAdd.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'
import { t } from '../../i18n/index.js'

// Loaded on first use so the AI import code stays out of the main bundle.
const AiImportFlow = lazy(() => import('../aiImport/AiImportFlow.jsx'))

const FORMS = {
  opportunity: OpportunityFormModal,
  knowledge: KnowledgeFormModal,
  internship: InternshipFormModal,
  project: ProjectFormModal,
  review: ReviewFormModal,
  event: EventFormModal,
  enterpriseEvent: EnterpriseEventFormModal,
  inbox: InboxItemFormModal,
}

const preview = (text, max = 80) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

/** Row for one Upcoming Events item (calendar event or enterprise event). */
function upcomingEventRow(item) {
  const isEnterprise = item.kind === 'enterprise'
  const record = isEnterprise ? item.enterpriseEvent : item.event
  const span = item.endDate !== item.startDate ? `${formatShortDate(item.startDate)} – ${formatShortDate(item.endDate)}` : formatShortDate(item.startDate)
  return {
    key: item.key,
    to: isEnterprise ? `/events/${record.id}` : `/calendar?month=${item.startDate.slice(0, 7)}&event=${record.id}`,
    primary: item.title,
    secondary: `${span} · ${formatItemTime(item)}`,
    aside: isEnterprise ? (
      <StatusBadge
        label={record.status === 'registered' ? getLabel(ENTERPRISE_EVENT_STATUSES, 'registered') : getLabel(ENTERPRISE_EVENT_TYPES, record.type)}
        tone={record.status === 'registered' ? 'primary' : 'neutral'}
      />
    ) : (
      <StatusBadge label={getLabel(EVENT_TYPES, record.type)} tone="info" />
    ),
  }
}

function greeting(hour) {
  if (hour < 12) return t('dashboard.greeting.morning')
  if (hour < 18) return t('dashboard.greeting.afternoon')
  return t('dashboard.greeting.evening')
}

const opportunityBadge = (status) => (
  <StatusBadge label={getLabel(OPPORTUNITY_STATUSES, status)} tone={STATUS_TONES.opportunity[status]} />
)

/** Dashboard (03 §3.1, 02 §B13). Every value is computed from the workspace on render. */
export default function DashboardPage() {
  const { active, workspace } = useWorkspace()
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [adding, setAdding] = useState(null) // FORMS key, or 'aiImport'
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
  const upcomingEvents = getUpcomingEvents(workspace, today)
  const inbox = getInboxSummary(workspace.inboxItems)
  const roadmap = getRoadmapSummary(workspace)
  const coffeeChats = getUpcomingCoffeeChats(workspace.coffeeChats, today)
  const preps = getUpcomingInterviewPreps(workspace, today)
  const weekActions = getWeekActions(workspace, today)

  const AddForm = adding ? (FORMS[adding] ?? null) : null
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
            ? t('dashboard.demoDescription')
            : t('dashboard.personalDescription')
        }
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setQuickAddOpen(true)}>
            {t('dashboard.quickAdd')}
          </Button>
        }
      />

      <TipBanner id={TIP_IDS.welcome} title={t('dashboard.tipTitle')} learnMoreTo="/help">
        {t('dashboard.tipBody')}
      </TipBanner>

      <div className="stat-grid">
        <StatCard
          label={t('dashboard.stats.saved')}
          value={metrics.savedOpportunities}
          icon={Briefcase}
          to="/opportunities"
          hint={t('dashboard.stats.savedHint')}
        />
        <StatCard
          label={t('dashboard.stats.active')}
          value={metrics.activeApplications}
          icon={Send}
          to="/opportunities?group=active"
          hint={t('dashboard.stats.activeHint')}
        />
        <StatCard
          label={t('dashboard.stats.upcoming')}
          value={metrics.upcomingDeadlines}
          icon={CalendarClock}
          to="/calendar"
          hint={t('dashboard.stats.upcomingHint', { days: UPCOMING_WINDOW_DAYS })}
          tone="accent"
        />
        <StatCard
          label={t('dashboard.stats.knowledge')}
          value={metrics.knowledgeItems}
          icon={BookOpen}
          to="/knowledge"
          hint={t('dashboard.stats.knowledgeHint')}
        />
      </div>

      {overdue.length > 0 && (
        <DashboardList
          title={t('dashboard.overdue')}
          headerExtra={<span className="dashboard-count">{overdue.length}</span>}
          tone="danger"
          viewAllTo="/opportunities?deadline=expired&group=open"
          viewAllLabel={t('dashboard.viewAllCount', { count: overdue.length })}
          rows={overdue.slice(0, DASHBOARD_LIST_SIZE).map((o) => ({
            key: o.id,
            to: `/opportunities/${o.id}`,
            primary: `${o.company} · ${o.position}`,
            secondary: (
              <span className="overdue-label">
                <AlertTriangle size={13} aria-hidden="true" />
                {t('dashboard.overdueLine', {
                  date: formatShortDate(o.deadline),
                  hint: describeDeadline(o.deadline, today).label.toLowerCase(),
                })}
              </span>
            ),
            aside: opportunityBadge(o.status),
          }))}
        />
      )}

      <div className="dashboard-columns">
        <DashboardList
          title={t('dashboard.topPriorities')}
          viewAllTo="/opportunities?group=open&sort=score"
          viewAllLabel={priorities.total > DASHBOARD_LIST_SIZE ? t('dashboard.viewAllCount', { count: priorities.total }) : t('dashboard.viewAll')}
          rows={priorities.items.map(({ opportunity: o, score }) => {
            const hint = o.deadline ? describeDeadline(o.deadline, today) : null
            return {
              key: o.id,
              to: `/opportunities/${o.id}`,
              primary: `${o.company} · ${o.position}`,
              // Score (priority) and deadline (urgency) are shown side by side, never combined.
              secondary: hint ? (
                <>
                  {t('dashboard.deadlineLine', { date: formatShortDate(o.deadline) })} · <span className={`deadline-hint--${hint.tone}`}>{hint.label}</span>
                </>
              ) : (
                t('dashboard.noDeadline')
              ),
              aside: <ScoreBadge score={score} size="sm" />,
            }
          })}
          footer={
            priorities.notEvaluated > 0 && (
              <p className="text-muted">
                {t('dashboard.notEvaluatedCount', { count: priorities.notEvaluated })}{' '}
                <Link to="/opportunities?group=open">{t('dashboard.reviewThem')}</Link>
              </p>
            )
          }
          empty={
            <EmptyState
              compact
              icon={Gauge}
              title={t('dashboard.noEvaluatedTitle')}
              description={t('dashboard.noEvaluatedText')}
              action={
                <Link className="btn btn--secondary btn--sm" to="/opportunities?group=open">
                  {t('dashboard.goToOpportunities')}
                </Link>
              }
            />
          }
        />

        <DashboardList
          title={t('dashboard.upcomingDeadlines')}
          viewAllTo="/calendar"
          viewAllLabel={t('dashboard.openCalendar')}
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
                  <StatusBadge label={t('dashboard.registration')} tone="primary" />
                ) : (
                  <StatusBadge label={t('dashboard.calendarEvent')} tone="info" />
                ),
            }
          })}
          empty={
            <EmptyState
              compact
              icon={CalendarClock}
              title={t('dashboard.noDeadlinesTitle', { days: UPCOMING_WINDOW_DAYS })}
              description={t('dashboard.noDeadlinesText')}
              action={addButton('event', t('dashboard.add.event'))}
            />
          }
        />

        <DashboardList
          title={t('dashboard.upcomingEvents')}
          viewAllTo="/calendar"
          viewAllLabel={t('dashboard.openCalendar')}
          rows={upcomingEvents.map(upcomingEventRow)}
          empty={
            <EmptyState
              compact
              icon={CalendarDays}
              title={t('dashboard.noEventsTitle', { days: UPCOMING_WINDOW_DAYS })}
              description={t('dashboard.noEventsText')}
              action={
                <div className="empty-state-actions">
                  {addButton('event', t('dashboard.add.event'))}
                  {addButton('enterpriseEvent', t('dashboard.add.enterpriseEvent'))}
                </div>
              }
            />
          }
        />

        <DashboardList
          title={t('dashboard.upcomingCoffeeChats')}
          viewAllTo="/coffee-chats?status=planned"
          viewAllLabel={t('dashboard.openCoffeeChats')}
          rows={coffeeChats.map((chat) => ({
            key: chat.id,
            to: `/coffee-chats/${chat.id}`,
            primary: chatTitle(chat),
            secondary: [formatShortDate(chat.meetingDate), chat.meetingTime || t('time.allDay'), chat.jobTitle].filter(Boolean).join(' · '),
            aside: chat.meetingType && <StatusBadge label={getLabel(MEETING_TYPES, chat.meetingType)} tone="neutral" />,
          }))}
          empty={
            <EmptyState
              compact
              icon={Coffee}
              title={t('dashboard.noCoffeeChatsTitle', { days: UPCOMING_WINDOW_DAYS })}
              description={t('dashboard.noCoffeeChatsText')}
              action={
                <Link className="btn btn--secondary btn--sm" to="/coffee-chats">
                  {t('dashboard.goToCoffeeChats')}
                </Link>
              }
            />
          }
        />

        {/* V0.4 §6: two cards, after coffee chats and before goals. */}
        <DashboardList
          title={t('dashboard.upcomingPreps')}
          headerExtra={
            preps.total > 0 && (
              <span className="dashboard-count dashboard-count--neutral">
                {preps.total}
                <span className="visually-hidden"> {t('dashboard.prepsCountHidden')}</span>
              </span>
            )
          }
          viewAllTo="/interview-prep"
          viewAllLabel={t('dashboard.openPreps')}
          rows={preps.items.map(({ prep, interviewDate }) => ({
            key: prep.id,
            to: `/interview-prep/${prep.id}`,
            primary: prep.title,
            secondary: [
              [prep.company, prep.position].filter(Boolean).join(' · '),
              interviewDate ? t('dashboard.prepInterviewOn', { date: formatShortDate(interviewDate) }) : t('dashboard.prepNoInterview'),
            ]
              .filter(Boolean)
              .join(' · '),
            aside: <StatusBadge label={getLabel(INTERVIEW_PREP_STATUSES, prep.status)} tone={STATUS_TONES.interviewPrep[prep.status]} />,
          }))}
          empty={
            <EmptyState
              compact
              icon={ClipboardList}
              title={t('dashboard.noPrepsTitle')}
              description={t('dashboard.noPrepsText')}
              action={
                <Link className="btn btn--secondary btn--sm" to="/interview-prep">
                  {t('dashboard.goToPreps')}
                </Link>
              }
            />
          }
        />

        <DashboardList
          title={t('dashboard.weekActions')}
          headerExtra={
            weekActions.total > 0 && (
              <span className="dashboard-count dashboard-count--neutral">
                {weekActions.total}
                <span className="visually-hidden"> {t('dashboard.weekActionsCountHidden')}</span>
              </span>
            )
          }
          viewAllTo="/roadmap"
          viewAllLabel={t('dashboard.openRoadmap')}
          rows={weekActions.items.map(({ action, goal, group }) => ({
            key: action.id,
            to: goal ? `/roadmap/${goal.id}` : '/roadmap',
            primary: action.title,
            secondary: [goal?.title, action.dueDate ? t('roadmap.dueOn', { date: formatShortDate(action.dueDate) }) : null].filter(Boolean).join(' · '),
            aside:
              group === 'overdue' ? (
                <StatusBadge label={t('dashboard.overdueBadge')} tone="danger" />
              ) : action.status === 'blocked' ? (
                <StatusBadge label={t('enums.roadmapStatus.blocked')} tone="warning" />
              ) : null,
          }))}
          empty={
            <EmptyState
              compact
              icon={ListChecks}
              title={t('dashboard.noWeekActionsTitle')}
              description={t('dashboard.noWeekActionsText')}
              action={
                <Link className="btn btn--secondary btn--sm" to="/roadmap">
                  {t('dashboard.goToRoadmap')}
                </Link>
              }
            />
          }
        />

        <DashboardList
          title={t('dashboard.activeGoals')}
          headerExtra={
            roadmap.activeCount > 0 && (
              <span className="dashboard-count dashboard-count--neutral">
                {roadmap.activeCount}
                <span className="visually-hidden"> {t('dashboard.activeGoalsCountHidden')}</span>
              </span>
            )
          }
          viewAllTo="/roadmap?status=in_progress"
          viewAllLabel={t('dashboard.openRoadmap')}
          rows={roadmap.goals.map(({ goal, progress }) => ({
            key: goal.id,
            to: `/roadmap/${goal.id}`,
            primary: goal.title,
            secondary: [
              goal.targetDate ? t('roadmap.targetOn', { date: formatDate(goal.targetDate) }) : t('dashboard.noTargetDate'),
              progress.percent === null
                ? t('roadmap.noMilestones')
                : t('roadmap.progressLabel', { completed: progress.completed, count: progress.total }),
            ].join(' · '),
            aside: progress.percent !== null && <span className="dashboard-percent">{t('roadmap.percent', { percent: progress.percent })}</span>,
          }))}
          empty={
            <EmptyState
              compact
              icon={Milestone}
              title={t('dashboard.noActiveGoalsTitle')}
              description={t('dashboard.noActiveGoalsText')}
              action={
                <Link className="btn btn--secondary btn--sm" to="/roadmap">
                  {t('dashboard.goToRoadmap')}
                </Link>
              }
            />
          }
        />

        <DashboardList
          title={t('dashboard.snapshot')}
          viewAllTo="/opportunities?group=active"
          rows={snapshot.map((o) => ({
            key: o.id,
            to: `/opportunities/${o.id}`,
            primary: o.company,
            secondary: t('dashboard.updatedOn', { position: o.position, date: formatTimestamp(o.updatedAt) }),
            aside: opportunityBadge(o.status),
          }))}
          empty={
            <EmptyState
              compact
              icon={Send}
              title={t('dashboard.noActiveTitle')}
              description={t('dashboard.noActiveText')}
              action={addButton('opportunity', t('dashboard.add.opportunity'))}
            />
          }
        />

        <DashboardList
          title={t('dashboard.recentKnowledge')}
          viewAllTo="/knowledge"
          rows={recentKnowledge.map((k) => ({
            key: k.id,
            to: `/knowledge/${k.id}`,
            primary: k.title,
            secondary: t('dashboard.addedOn', { label: getLabel(KNOWLEDGE_CATEGORIES, k.category), date: formatTimestamp(k.createdAt) }),
          }))}
          empty={
            <EmptyState
              compact
              icon={BookOpen}
              title={t('dashboard.noKnowledgeTitle')}
              description={t('dashboard.noKnowledgeText')}
              action={addButton('knowledge', t('dashboard.add.knowledge'))}
            />
          }
        />

        <DashboardList
          title={t('dashboard.recentExperiences')}
          viewAllTo="/experience"
          rows={recentExperiences.map(({ kind, record, title }) => ({
            key: `${kind}:${record.id}`,
            to: kind === 'internship' ? `/experience?internship=${record.id}` : `/experience?tab=projects&project=${record.id}`,
            primary: title,
            secondary: [
              t(kind === 'internship' ? 'records.title.internships' : 'records.title.projects'),
              formatPeriod(record.startDate, record.endDate, { openEndLabel: kind === 'internship' ? t('time.present') : null }),
            ]
              .filter(Boolean)
              .join(' · '),
          }))}
          empty={
            <EmptyState
              compact
              icon={Briefcase}
              title={t('dashboard.noExperiencesTitle')}
              description={t('dashboard.noExperiencesText')}
              action={
                <div className="empty-state-actions">
                  {addButton('internship', t('dashboard.add.internship'))}
                  {addButton('project', t('dashboard.add.project'))}
                </div>
              }
            />
          }
        />

        <DashboardList
          title={t('dashboard.inbox')}
          headerExtra={
            inbox.openCount > 0 && (
              <span className="dashboard-count dashboard-count--neutral">
                {inbox.openCount}
                <span className="visually-hidden"> {t('dashboard.openCountHidden')}</span>
              </span>
            )
          }
          viewAllTo="/inbox"
          viewAllLabel={t('dashboard.openInbox')}
          rows={inbox.latest.map((item) => ({
            key: item.id,
            to: '/inbox',
            primary: preview(item.content),
            secondary: t('dashboard.addedOn', { label: getLabel(INBOX_TYPES, item.type), date: formatTimestamp(item.createdAt) }),
          }))}
          empty={
            <EmptyState
              compact
              icon={Inbox}
              title={t('dashboard.inboxClearTitle')}
              description={t('dashboard.inboxClearText')}
              action={addButton('inbox', t('dashboard.add.inbox'))}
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
      {adding === 'aiImport' && (
        <Suspense fallback={null}>
          <AiImportFlow onClose={() => setAdding(null)} />
        </Suspense>
      )}
    </>
  )
}
