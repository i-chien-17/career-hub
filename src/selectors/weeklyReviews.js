/**
 * Weekly Review (V0.4 F06 §4.6.5, FR-RM-09 – FR-RM-11). Pure helpers: weeks
 * start on Monday; the actions shown while writing are only a reference —
 * a review stores just what the user writes.
 */
import { addDays, getLocalToday, isValidDateString } from '../utils/date.js'
import { actionPlace } from './roadmap.js'

/** Monday of the week that contains `date` ("YYYY-MM-DD"). */
export function weekStartOf(date) {
  const [y, m, d] = date.split('-').map(Number)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sunday
  return addDays(date, weekday === 0 ? -6 : 1 - weekday)
}

/** { start, end } — Monday to Sunday. */
export const weekRange = (weekStart) => ({ start: weekStart, end: addDays(weekStart, 6) })

/** Local calendar date of an ISO timestamp. */
const localDateOf = (iso) => getLocalToday(new Date(iso))

const inWeek = (date, { start, end }) => Boolean(date) && date >= start && date <= end

const withPlace = (workspace) => (action) => ({ action, ...actionPlace(workspace, action) })

/**
 * Actions to look at while writing the review of `weekStart`:
 * completed: completed during the week (by completedAt; older actions without
 *   completedAt are not listed);
 * due: due during the week or earlier and not completed;
 * blocked: currently Blocked.
 * completedHours: total estimated hours of the completed ones.
 */
export function weekActionSummary(workspace, weekStart) {
  if (!isValidDateString(weekStart)) return { completed: [], due: [], blocked: [], completedHours: 0 }
  const range = weekRange(weekStart)
  const actions = workspace.roadmapActions
  const byDate = (field) => (a, b) => String(a[field] ?? '').localeCompare(String(b[field] ?? ''))
  const completed = actions
    .filter((a) => a.status === 'completed' && a.completedAt && inWeek(localDateOf(a.completedAt), range))
    .sort(byDate('completedAt'))
  const due = actions.filter((a) => a.status !== 'completed' && a.dueDate && a.dueDate <= range.end).sort(byDate('dueDate'))
  const blocked = actions.filter((a) => a.status === 'blocked').sort(byDate('dueDate'))
  const place = withPlace(workspace)
  return {
    completed: completed.map(place),
    due: due.map(place),
    blocked: blocked.map(place),
    completedHours: completed.reduce((sum, a) => sum + (a.estimatedHours ?? 0), 0),
  }
}

/** Reviews, latest week first. */
export const sortWeeklyReviews = (reviews) => [...reviews].sort((a, b) => b.weekStart.localeCompare(a.weekStart))

/** The review already written for this week, except `excludeId`. */
export const reviewForWeek = (workspace, weekStart, excludeId = null) =>
  workspace.weeklyReviews.find((review) => review.weekStart === weekStart && review.id !== excludeId) ?? null
