/**
 * Knowledge–Experience links (V0.2 §3.2, D7). The only source of truth is
 * knowledgeItems.relatedInternshipIds / relatedProjectIds; the experience
 * side is derived here, so both sides always show the same links.
 */
import { formatPeriod, sortByPeriod } from './experience.js'
import { t } from '../i18n/index.js'

/** Experience collections that can be linked, in display order. */
const linkable = (collection, field) => ({
  collection,
  field,
  get group() {
    return t(`lists.experienceGroups.${collection}`)
  },
})

export const LINKABLE_EXPERIENCE = [linkable('internships', 'relatedInternshipIds'), linkable('projects', 'relatedProjectIds')]

const byCollection = Object.fromEntries(LINKABLE_EXPERIENCE.map((entry) => [entry.collection, entry]))

/** knowledgeItems field that stores links to `collection`. */
export function linkFieldFor(collection) {
  const entry = byCollection[collection]
  if (!entry) throw new Error(`Unknown experience collection: ${collection}`)
  return entry.field
}

/** "Brightline · Data Analyst Intern" or the project name. */
export function experienceLabel(collection, record) {
  return collection === 'internships' ? `${record.company} · ${record.position}` : record.name
}

export function experiencePeriod(collection, record) {
  return formatPeriod(record.startDate, record.endDate, collection === 'projects' ? { openEndLabel: null } : undefined)
}

/** Link that opens the record's view in Experience Hub. */
export function experienceHref(collection, id) {
  return collection === 'internships' ? `/experience?internship=${id}` : `/experience?tab=projects&project=${id}`
}

/** Option/list key for one experience: "internships:<id>". */
export const experienceKey = (collection, id) => `${collection}:${id}`

/** Inverse of experienceKey; splits on the first ":" only. */
export function parseExperienceKey(key) {
  const at = key.indexOf(':')
  return { collection: key.slice(0, at), id: key.slice(at + 1) }
}

/**
 * Linked internships, then projects (each most recent first).
 * IDs that no longer resolve are skipped.
 * @returns {{ collection, record }[]}
 */
export function getLinkedExperiences(workspace, knowledgeItem) {
  return LINKABLE_EXPERIENCE.flatMap(({ collection, field }) => {
    const ids = new Set(knowledgeItem[field] ?? [])
    return sortByPeriod(workspace[collection].filter((record) => ids.has(record.id))).map((record) => ({ collection, record }))
  })
}

/** Knowledge items linked to one internship or project, by title. */
export function getLinkedKnowledge(workspace, collection, id) {
  const field = linkFieldFor(collection)
  return workspace.knowledgeItems
    .filter((item) => (item[field] ?? []).includes(id))
    .sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }))
}

/**
 * Experiences that can still be linked to `knowledgeItem`, grouped for a
 * <select> with optgroups. Empty groups are omitted.
 * @returns {{ collection, group, options: { value, label }[] }[]}
 */
export function linkableExperienceOptions(workspace, knowledgeItem) {
  return LINKABLE_EXPERIENCE.map(({ collection, field, group }) => {
    const linked = new Set(knowledgeItem[field] ?? [])
    return {
      collection,
      group,
      options: sortByPeriod(workspace[collection].filter((record) => !linked.has(record.id))).map((record) => ({
        value: experienceKey(collection, record.id),
        label: experienceLabel(collection, record),
      })),
    }
  }).filter((entry) => entry.options.length > 0)
}

/** Knowledge items not yet linked to the experience, by title. */
export function linkableKnowledgeOptions(workspace, collection, id) {
  const field = linkFieldFor(collection)
  return workspace.knowledgeItems
    .filter((item) => !(item[field] ?? []).includes(id))
    .sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }))
    .map((item) => ({ value: item.id, label: item.title }))
}

/** New ID list with `id` added (end) or removed; same array when unchanged. */
export function withLink(ids, id, linked) {
  const list = ids ?? []
  if (linked) return list.includes(id) ? list : [...list, id]
  return list.includes(id) ? list.filter((item) => item !== id) : list
}
