/**
 * Dashboard metrics and lists (02 §B13), computed from the source
 * collections on every render — no KPI is stored.
 */
import { STATUS_GROUPS } from '../data/schema.js'
import { addDays, compareDateStrings } from '../utils/date.js'
import { buildWorkspaceCalendarItems, compareItems, deriveDeadlineItems, deriveRegistrationItems } from './calendar.js'
import { goalProgress, sortGoals } from './roadmap.js'
import { weekRange, weekStartOf } from './weeklyReviews.js'

export const UPCOMING_WINDOW_DAYS = 14
const LIST_SIZE = 5
const RECENT_SIZE = 3

const inGroup = (group) => (opportunity) => STATUS_GROUPS[group].statuses.includes(opportunity.status)

/**
 * Upcoming Deadlines set: non-terminal derived opportunity deadlines plus
 * manual "deadline" events with status "upcoming", deduplicated, plus
 * registration deadlines of enterprise events still "saved" (V0.2), dated
 * within [today, today + 14 days] inclusive. Sorted by date, then title.
 * @returns {{ key, date, title, source: 'opportunity' | 'event' | 'registration', opportunityId?, status?, eventId? }[]}
 */
export function getUpcomingDeadlines(workspace, today) {
  const end = addDays(today, UPCOMING_WINDOW_DAYS)
  const inWindow = (date) => compareDateStrings(date, today) >= 0 && compareDateStrings(date, end) <= 0

  const derived = deriveDeadlineItems(workspace.opportunities, workspace.calendarEvents)
    .filter((item) => !item.isTerminal && inWindow(item.date))
    .map((item) => ({
      key: `opportunity:${item.opportunityId}`,
      date: item.date,
      title: item.title,
      source: 'opportunity',
      opportunityId: item.opportunityId,
      status: item.status,
    }))

  const manual = workspace.calendarEvents
    .filter((event) => event.type === 'deadline' && event.status === 'upcoming' && inWindow(event.startDate))
    .map((event) => ({
      key: `event:${event.id}`,
      date: event.startDate,
      title: event.title,
      source: 'event',
      eventId: event.id,
      opportunityId: event.relatedOpportunityId,
    }))

  // Only events not yet registered still need action (same rule as the calendar agenda).
  const registrations = deriveRegistrationItems(workspace.enterpriseEvents ?? [])
    .filter((item) => !item.isDone && inWindow(item.date))
    .map((item) => ({
      key: `registration:${item.eventId}`,
      date: item.date,
      title: item.title,
      source: 'registration',
      eventId: item.eventId,
    }))

  return [...derived, ...manual, ...registrations].sort((a, b) => compareDateStrings(a.date, b.date) || a.title.localeCompare(b.title))
}

/**
 * Overdue: opportunities whose deadline is before today and whose status is
 * in group "open" (not offered/rejected/withdrawn/closed). A deadline equal
 * to today is not overdue. Most overdue first. Manual events are not included.
 */
export function getOverdueOpportunities(opportunities, today) {
  return opportunities
    .filter((o) => o.deadline && compareDateStrings(o.deadline, today) < 0 && inGroup('open')(o))
    .sort((a, b) => compareDateStrings(a.deadline, b.deadline) || a.company.localeCompare(b.company))
}

export function getDashboardMetrics(workspace, today) {
  return {
    savedOpportunities: workspace.opportunities.length,
    activeApplications: workspace.opportunities.filter(inGroup('active')).length,
    upcomingDeadlines: getUpcomingDeadlines(workspace, today).length,
    knowledgeItems: workspace.knowledgeItems.length,
  }
}

/** Up to 5 active applications, most recently updated first. */
export function getApplicationSnapshot(opportunities) {
  return opportunities
    .filter(inGroup('active'))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, LIST_SIZE)
}

/** 3 most recent knowledge items by createdAt. */
export function getRecentKnowledge(knowledgeItems) {
  return [...knowledgeItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, RECENT_SIZE)
}

/** 3 most recently updated internships or projects combined. */
export function getRecentExperiences(internships, projects) {
  return [
    ...internships.map((record) => ({ kind: 'internship', record, title: `${record.company} · ${record.position}` })),
    ...projects.map((record) => ({ kind: 'project', record, title: record.name })),
  ]
    .sort((a, b) => b.record.updatedAt.localeCompare(a.record.updatedAt))
    .slice(0, RECENT_SIZE)
}

/**
 * Upcoming Events (V0.2 D17): things to attend in [today, today + 14 days],
 * kept apart from Upcoming Deadlines. Calendar events that are not
 * "deadline" events and are still "upcoming", plus enterprise events that are
 * saved or registered. Multi-day items already running today are included.
 * Sorted like the calendar agenda; at most 5.
 * @returns calendar items (kind 'event' | 'enterprise', see calendar.js)
 */
export function getUpcomingEvents(workspace, today) {
  const end = addDays(today, UPCOMING_WINDOW_DAYS)
  return buildWorkspaceCalendarItems(workspace)
    .filter((item) => compareDateStrings(item.endDate, today) >= 0 && compareDateStrings(item.startDate, end) <= 0)
    .filter((item) => {
      if (item.kind === 'event') return item.event.type !== 'deadline' && item.event.status === 'upcoming'
      if (item.kind === 'enterprise') return ['saved', 'registered'].includes(item.enterpriseEvent.status)
      return false
    })
    .sort(compareItems)
    .slice(0, LIST_SIZE)
}

/** Career Inbox card (V0.2 D17): open (not archived) count and the 3 newest open items. */
export function getInboxSummary(inboxItems) {
  const open = inboxItems.filter((item) => !item.archivedAt)
  return {
    openCount: open.length,
    latest: [...open].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, RECENT_SIZE),
  }
}

/**
 * Active Roadmap Goals (V0.3 §4.2): number of goals in progress and the 3
 * that come first in the roadmap order (earliest target date first,
 * undated last), each with its milestone progress.
 */
export function getRoadmapSummary(workspace) {
  const active = (workspace.roadmapGoals ?? []).filter((goal) => goal.status === 'in_progress')
  return {
    activeCount: active.length,
    goals: sortGoals(active)
      .slice(0, RECENT_SIZE)
      .map((goal) => ({ goal, progress: goalProgress(workspace, goal.id) })),
  }
}

/**
 * Upcoming Coffee Chats (V0.3 §4.2): planned chats dated within
 * [today, today + 14 days], soonest first (untimed before timed that day,
 * like the calendar), at most 5.
 */
export function getUpcomingCoffeeChats(coffeeChats, today) {
  const end = addDays(today, UPCOMING_WINDOW_DAYS)
  return (coffeeChats ?? [])
    .filter((chat) => chat.status === 'planned' && compareDateStrings(chat.meetingDate, today) >= 0 && compareDateStrings(chat.meetingDate, end) <= 0)
    .sort(
      (a, b) =>
        compareDateStrings(a.meetingDate, b.meetingDate) ||
        Number(Boolean(a.meetingTime)) - Number(Boolean(b.meetingTime)) ||
        (a.meetingTime ?? '').localeCompare(b.meetingTime ?? '') ||
        String(a.createdAt).localeCompare(String(b.createdAt)),
    )
    .slice(0, LIST_SIZE)
}

/**
 * Upcoming Interview Preparation (V0.4 §6): preparations not yet completed.
 * A preparation has no date of its own (Q14), so the date is the next
 * upcoming "interview" calendar event of the same opportunity, if any.
 * Dated first (soonest first), then undated by last update. At most 5.
 * @returns {{ total: number, items: { prep, interviewDate: string | null }[] }}
 */
export function getUpcomingInterviewPreps(workspace, today) {
  const nextInterview = new Map()
  for (const event of workspace.calendarEvents ?? []) {
    if (event.type !== 'interview' || event.status !== 'upcoming' || !event.relatedOpportunityId) continue
    if (compareDateStrings(event.startDate, today) < 0) continue
    const current = nextInterview.get(event.relatedOpportunityId)
    if (!current || compareDateStrings(event.startDate, current) < 0) nextInterview.set(event.relatedOpportunityId, event.startDate)
  }
  const open = (workspace.interviewPreparations ?? []).filter((prep) => prep.status !== 'completed')
  const items = open
    .map((prep) => ({ prep, interviewDate: (prep.opportunityId && nextInterview.get(prep.opportunityId)) || null }))
    .sort(
      (a, b) =>
        Number(!a.interviewDate) - Number(!b.interviewDate) ||
        (a.interviewDate && b.interviewDate ? compareDateStrings(a.interviewDate, b.interviewDate) : 0) ||
        String(b.prep.updatedAt).localeCompare(String(a.prep.updatedAt)),
    )
  return { total: open.length, items: items.slice(0, LIST_SIZE) }
}

/**
 * This Week's Actions (V0.4 §6): Roadmap actions that are not completed or
 * on hold, and are blocked or due by the end of this week (Monday–Sunday,
 * as in weekly reviews) — so overdue ones are included. Overdue first, then
 * due this week, then blocked without a date in this week; by due date. At most 5.
 * @returns {{ total: number, items: { action, goal, group: 'overdue' | 'week' | 'blocked' }[] }}
 */
export function getWeekActions(workspace, today) {
  const { end } = weekRange(weekStartOf(today))
  const milestones = new Map((workspace.roadmapMilestones ?? []).map((m) => [m.id, m]))
  const goals = new Map((workspace.roadmapGoals ?? []).map((g) => [g.id, g]))
  const rank = { overdue: 0, week: 1, blocked: 2 }
  const items = (workspace.roadmapActions ?? [])
    .filter((action) => action.status !== 'completed' && action.status !== 'on_hold')
    .map((action) => {
      const due = action.dueDate
      const group = due && compareDateStrings(due, today) < 0 ? 'overdue' : due && compareDateStrings(due, end) <= 0 ? 'week' : action.status === 'blocked' ? 'blocked' : null
      return { action, goal: goals.get(milestones.get(action.milestoneId)?.goalId) ?? null, group }
    })
    .filter((item) => item.group)
    .sort(
      (a, b) =>
        rank[a.group] - rank[b.group] ||
        (a.action.dueDate && b.action.dueDate ? compareDateStrings(a.action.dueDate, b.action.dueDate) : Number(!a.action.dueDate) - Number(!b.action.dueDate)) ||
        a.action.title.localeCompare(b.action.title),
    )
  return { total: items.length, items: items.slice(0, LIST_SIZE) }
}

export const DASHBOARD_LIST_SIZE = LIST_SIZE
