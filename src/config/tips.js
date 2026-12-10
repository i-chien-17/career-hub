/**
 * First-use tips (04 §3.6). Each tip is shown until the user closes it; the
 * closed ids live in meta.dismissedTips, shared by both workspaces and never
 * exported. Pure functions only — the provider persists the result.
 */

export const TIP_IDS = Object.freeze({
  welcome: 'dashboard-welcome',
  calendar: 'calendar-sources',
  events: 'enterprise-events',
  evaluation: 'evaluation-score',
  roadmap: 'career-roadmap',
  coffeeChat: 'coffee-chat',
})

export const isTipDismissed = (meta, id) => Array.isArray(meta?.dismissedTips) && meta.dismissedTips.includes(id)

/** Returns a new list with `id` added once; invalid ids leave the list unchanged. */
export function addDismissedTip(list, id) {
  const current = Array.isArray(list) ? list : []
  if (typeof id !== 'string' || !id || current.includes(id)) return current
  return [...current, id]
}
