/**
 * Career Roadmap logic (pure, V0.3 §3.3): goal ordering and filtering,
 * progress, children in display order, and Career Inbox link options.
 */
import { ROADMAP_STATUSES } from '../data/schema.js'
import { sortedSiblings } from '../data/workspaceOps.js'

const STATUSES = new Set(ROADMAP_STATUSES.map((s) => s.value))

/** Goals list order: active work first, finished work last. */
const STATUS_RANK = { in_progress: 0, not_started: 1, on_hold: 2, completed: 3 }

export const DEFAULT_ROADMAP_QUERY = { status: '' }

export function parseRoadmapQuery(params) {
  const status = params.get('status')
  return { status: status && STATUSES.has(status) ? status : '' }
}

/** Query → URL search params, omitting defaults. */
export function toRoadmapSearchParams(query) {
  const params = new URLSearchParams()
  if (query.status) params.set('status', query.status)
  return params
}

export function filterGoals(goals, query) {
  return query.status ? goals.filter((goal) => goal.status === query.status) : goals
}

/**
 * Status (in progress, not started, on hold, completed), then target date
 * (earliest first, undated last), then newest first.
 */
export function sortGoals(goals) {
  return [...goals].sort(
    (a, b) =>
      (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9) ||
      compareOptionalDates(a.targetDate, b.targetDate) ||
      String(b.createdAt).localeCompare(String(a.createdAt)),
  )
}

function compareOptionalDates(a, b) {
  if (a && b) return a.localeCompare(b)
  if (a) return -1
  if (b) return 1
  return 0
}

/** Milestones of a goal in display (sortOrder) order. */
export const goalMilestones = (workspace, goalId) => sortedSiblings(workspace, 'roadmapMilestones', goalId)

/** Actions of a milestone in display (sortOrder) order. */
export const milestoneActions = (workspace, milestoneId) => sortedSiblings(workspace, 'roadmapActions', milestoneId)

/**
 * Goal progress = completed milestones ÷ all milestones (§3.3).
 * percent is null when the goal has no milestones, so the UI shows
 * "No milestones yet" instead of a misleading 0%.
 * Action status never counts: only milestone status is used.
 */
export function goalProgress(workspace, goalId) {
  const milestones = workspace.roadmapMilestones.filter((m) => m.goalId === goalId)
  const total = milestones.length
  const completed = milestones.filter((m) => m.status === 'completed').length
  return { total, completed, percent: total === 0 ? null : Math.round((completed / total) * 100) }
}

/** { done, total } for the actions under a milestone. */
export function actionCounts(workspace, milestoneId) {
  const actions = workspace.roadmapActions.filter((a) => a.milestoneId === milestoneId)
  return { total: actions.length, completed: actions.filter((a) => a.status === 'completed').length }
}

/** Number of actions under all of a goal's milestones. */
export function goalActionCount(workspace, goalId) {
  const milestoneIds = new Set(workspace.roadmapMilestones.filter((m) => m.goalId === goalId).map((m) => m.id))
  return workspace.roadmapActions.filter((a) => milestoneIds.has(a.milestoneId)).length
}

/** Count of goals per status, for the filter. */
export function countGoalsByStatus(goals) {
  const counts = Object.fromEntries(ROADMAP_STATUSES.map((s) => [s.value, 0]))
  for (const goal of goals) if (goal.status in counts) counts[goal.status] += 1
  return counts
}

/** Short one-line label for an inbox item. */
export function inboxItemLabel(item, max = 80) {
  const text = String(item.content ?? '').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** Linked inbox items that still exist, in the goal's link order. */
export function linkedInboxItems(workspace, goal) {
  const byId = new Map(workspace.inboxItems.map((item) => [item.id, item]))
  return (goal.linkedInboxItemIds ?? []).map((id) => byId.get(id)).filter(Boolean)
}

/**
 * Inbox items that can still be linked to the goal, split into open and
 * archived (newest first in each).
 * @returns {{ open: object[], archived: object[] }}
 */
export function linkableInboxItems(workspace, goal) {
  const linked = new Set(goal.linkedInboxItemIds ?? [])
  const available = workspace.inboxItems
    .filter((item) => !linked.has(item.id))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  return {
    open: available.filter((item) => !item.archivedAt),
    archived: available.filter((item) => item.archivedAt),
  }
}

/**
 * Milestones grouped by goal, for choosing where a new action goes
 * (V0.4 FR-CH-12). Goals in list order; goals without milestones are left out.
 * @returns {{ group: string, options: { value: string, label: string }[] }[]}
 */
export function milestoneChoices(workspace) {
  return sortGoals(workspace.roadmapGoals)
    .map((goal) => ({
      group: goal.title,
      options: goalMilestones(workspace, goal.id).map((milestone) => ({ value: milestone.id, label: milestone.title })),
    }))
    .filter((group) => group.options.length > 0)
}

/** Where an action lives: its milestone and goal (or null when missing). */
export function actionPlace(workspace, action) {
  const milestone = workspace.roadmapMilestones.find((m) => m.id === action.milestoneId) ?? null
  const goal = milestone ? (workspace.roadmapGoals.find((g) => g.id === milestone.goalId) ?? null) : null
  return { milestone, goal }
}
