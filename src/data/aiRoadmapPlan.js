/**
 * AI Roadmap Planning (V0.4 §4.6.7, D6): checks the JSON a user pastes back
 * from an external AI, checks the edited preview again before saving, and
 * turns it into one batch for createRecords. Pure: nothing is written here.
 *
 * Only title, description, targetDate / dueDate, priority, and
 * estimatedHours are read. Status is always Not Started; ids, links, and any
 * other field are ignored (and reported). Any problem rejects the whole plan.
 */
import { isValidDateString } from '../utils/date.js'
import { stripCodeFence } from './aiImport.js'
import { t } from '../i18n/index.js'

export const PLAN_LIMITS = { milestones: 10, actionsPerMilestone: 10, actions: 100 }

const MILESTONE_FIELDS = ['title', 'description', 'targetDate', 'actions']
const ACTION_FIELDS = ['title', 'description', 'dueDate', 'priority', 'estimatedHours']
const PRIORITY_VALUES = ['high', 'medium', 'low']

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isBlank = (value) => value === undefined || value === null

/** "Milestone 2" / "Milestone 2, action 3" (1-based) in the active language. */
export function planLocation(milestoneIndex, actionIndex = null) {
  return actionIndex === null
    ? t('aiPlan.location.milestone', { m: milestoneIndex + 1 })
    : t('aiPlan.location.action', { m: milestoneIndex + 1, a: actionIndex + 1 })
}

const problem = (path, code, params = {}) => ({
  path,
  code,
  message: path ? t('aiPlan.errors.at', { location: path.location, detail: t(`aiPlan.errors.${code}`, params) }) : t(`aiPlan.errors.${code}`, params),
})

/* ------------------------------------------------------------------ */
/* Field rules (§4.6.7 table), shared by the paste check and preview   */
/* ------------------------------------------------------------------ */

function checkTitle(value, path, errors) {
  if (typeof value !== 'string' || !value.trim()) errors.push(problem(path, 'title', { field: 'title' }))
}

function checkText(value, field, path, errors) {
  if (!isBlank(value) && typeof value !== 'string') errors.push(problem(path, 'text', { field }))
}

function checkDate(value, field, path, errors) {
  if (!isBlank(value) && !(typeof value === 'string' && isValidDateString(value))) errors.push(problem(path, 'date', { field }))
}

function checkPriority(value, path, errors) {
  if (!isBlank(value) && !PRIORITY_VALUES.includes(value)) errors.push(problem(path, 'priority', { field: 'priority', values: PRIORITY_VALUES.join(', ') }))
}

/** JSON numbers only: 0, 4 and null pass; "4", 2.5 and -1 do not. */
function checkHours(value, path, errors) {
  if (isBlank(value)) return
  if (typeof value === 'string') errors.push(problem(path, 'hoursString', { field: 'estimatedHours', value: JSON.stringify(value) }))
  else if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) errors.push(problem(path, 'hours', { field: 'estimatedHours' }))
}

const textOrNull = (value) => (typeof value === 'string' && value.trim() ? value : null)

/* ------------------------------------------------------------------ */
/* Pasted JSON                                                         */
/* ------------------------------------------------------------------ */

/**
 * Parses and checks the whole pasted plan before anything is shown.
 * @returns {{ ok: true, plan: { milestones: object[] }, ignored: { milestone: string[], action: string[], top: string[] } }
 *         | { ok: false, errors: { path, code, message }[] }}
 */
export function parseRoadmapPlan(raw) {
  const text = stripCodeFence(raw)
  if (!text) return { ok: false, errors: [problem(null, 'empty')] }
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    return { ok: false, errors: [problem(null, 'invalidJson', { detail: error.message })] }
  }
  if (!isPlainObject(data) || !Array.isArray(data.milestones)) return { ok: false, errors: [problem(null, 'shape')] }

  const errors = []
  const ignored = { top: Object.keys(data).filter((key) => key !== 'milestones'), milestone: new Set(), action: new Set() }
  const milestones = data.milestones

  if (milestones.length === 0) errors.push(problem(null, 'noMilestones'))
  if (milestones.length > PLAN_LIMITS.milestones) errors.push(problem(null, 'tooManyMilestones', { count: milestones.length, max: PLAN_LIMITS.milestones }))

  let totalActions = 0
  const plan = milestones.map((milestone, m) => {
    const path = { m, location: planLocation(m) }
    if (!isPlainObject(milestone)) {
      errors.push(problem(path, 'notObject'))
      return null
    }
    for (const key of Object.keys(milestone)) if (!MILESTONE_FIELDS.includes(key)) ignored.milestone.add(key)
    checkTitle(milestone.title, path, errors)
    checkText(milestone.description, 'description', path, errors)
    checkDate(milestone.targetDate, 'targetDate', path, errors)

    let actions = milestone.actions
    if (actions === undefined) actions = []
    else if (!Array.isArray(actions)) {
      errors.push(problem(path, 'actionsArray'))
      actions = []
    }
    if (actions.length > PLAN_LIMITS.actionsPerMilestone) errors.push(problem(path, 'tooManyActions', { count: actions.length, max: PLAN_LIMITS.actionsPerMilestone }))
    totalActions += actions.length

    return {
      title: typeof milestone.title === 'string' ? milestone.title.trim() : '',
      description: textOrNull(milestone.description),
      targetDate: milestone.targetDate ?? null,
      actions: actions.map((action, a) => {
        const actionPath = { m, a, location: planLocation(m, a) }
        if (!isPlainObject(action)) {
          errors.push(problem(actionPath, 'notObject'))
          return null
        }
        for (const key of Object.keys(action)) if (!ACTION_FIELDS.includes(key)) ignored.action.add(key)
        checkTitle(action.title, actionPath, errors)
        checkText(action.description, 'description', actionPath, errors)
        checkDate(action.dueDate, 'dueDate', actionPath, errors)
        checkPriority(action.priority, actionPath, errors)
        checkHours(action.estimatedHours, actionPath, errors)
        return {
          title: typeof action.title === 'string' ? action.title.trim() : '',
          description: textOrNull(action.description),
          dueDate: action.dueDate ?? null,
          priority: action.priority ?? null,
          estimatedHours: action.estimatedHours ?? null,
        }
      }),
    }
  })
  if (totalActions > PLAN_LIMITS.actions) errors.push(problem(null, 'tooManyTotal', { count: totalActions, max: PLAN_LIMITS.actions }))

  if (errors.length) return { ok: false, errors }
  return {
    ok: true,
    plan: { milestones: plan },
    ignored: { top: ignored.top, milestone: [...ignored.milestone], action: [...ignored.action] },
  }
}

/* ------------------------------------------------------------------ */
/* Preview (edited on screen) → checked again → batch                  */
/* ------------------------------------------------------------------ */

let draftKey = 0
const nextKey = () => `d${++draftKey}`

/** Form values for the preview: every value a string, with stable keys. */
export function planToDraft(plan) {
  const str = (value) => (value === null || value === undefined ? '' : String(value))
  return plan.milestones.map((milestone) => ({
    key: nextKey(),
    title: milestone.title,
    description: str(milestone.description),
    targetDate: str(milestone.targetDate),
    actions: milestone.actions.map((action) => ({
      key: nextKey(),
      title: action.title,
      description: str(action.description),
      dueDate: str(action.dueDate),
      priority: str(action.priority),
      estimatedHours: str(action.estimatedHours),
    })),
  }))
}

/**
 * Checks the edited preview again (same rules and limits).
 * @returns {{ ok: true, plan } | { ok: false, errors: { [fieldId]: message }, general: string[] }}
 *   fieldId: `${milestoneKey}.${field}` or `${actionKey}.${field}`
 */
export function checkDraft(draft) {
  const errors = {}
  const general = []
  const field = (key, name, message) => {
    errors[`${key}.${name}`] = message
  }
  const required = () => t('aiPlan.errors.titleRequired')
  const badDate = () => t('aiPlan.errors.dateField')

  if (draft.length === 0) general.push(t('aiPlan.errors.noMilestones'))
  if (draft.length > PLAN_LIMITS.milestones) general.push(t('aiPlan.errors.tooManyMilestones', { count: draft.length, max: PLAN_LIMITS.milestones }))
  const total = draft.reduce((sum, m) => sum + m.actions.length, 0)
  if (total > PLAN_LIMITS.actions) general.push(t('aiPlan.errors.tooManyTotal', { count: total, max: PLAN_LIMITS.actions }))

  const milestones = draft.map((m) => {
    if (!m.title.trim()) field(m.key, 'title', required())
    if (m.targetDate && !isValidDateString(m.targetDate)) field(m.key, 'targetDate', badDate())
    if (m.actions.length > PLAN_LIMITS.actionsPerMilestone) field(m.key, 'actions', t('aiPlan.errors.tooManyActionsShort', { max: PLAN_LIMITS.actionsPerMilestone }))
    return {
      title: m.title.trim(),
      description: m.description.trim() ? m.description : null,
      targetDate: m.targetDate || null,
      actions: m.actions.map((a) => {
        if (!a.title.trim()) field(a.key, 'title', required())
        if (a.dueDate && !isValidDateString(a.dueDate)) field(a.key, 'dueDate', badDate())
        if (a.priority && !PRIORITY_VALUES.includes(a.priority)) field(a.key, 'priority', t('aiPlan.errors.priorityField'))
        const hours = a.estimatedHours.trim()
        if (hours && !/^\d+$/.test(hours)) field(a.key, 'estimatedHours', t('aiPlan.errors.hoursField'))
        return {
          title: a.title.trim(),
          description: a.description.trim() ? a.description : null,
          dueDate: a.dueDate || null,
          priority: a.priority || null,
          estimatedHours: hours && /^\d+$/.test(hours) ? Number(hours) : null,
        }
      }),
    }
  })

  if (general.length || Object.keys(errors).length) return { ok: false, errors, general }
  return { ok: true, plan: { milestones } }
}

/**
 * Items for createRecords: new milestones (after the goal's existing ones),
 * each followed by its actions. Status is always Not Started.
 */
export function planToBatch(goalId, plan) {
  return plan.milestones.flatMap((milestone, m) => {
    const key = `m${m}`
    return [
      {
        key,
        collection: 'roadmapMilestones',
        input: { goalId, title: milestone.title, description: milestone.description, targetDate: milestone.targetDate, status: 'not_started' },
      },
      ...milestone.actions.map((action) => ({
        collection: 'roadmapActions',
        parents: { milestoneId: key },
        input: { ...action, status: 'not_started' },
      })),
    ]
  })
}

/** Counts for the confirm button. */
export const planCounts = (plan) => ({
  milestones: plan.milestones.length,
  actions: plan.milestones.reduce((sum, m) => sum + m.actions.length, 0),
})
