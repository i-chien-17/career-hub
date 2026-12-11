/**
 * Page links for records shown as related items (V0.4: interview preparation
 * and roadmap action links). Pure.
 */
import { experienceHref } from './knowledgeLinks.js'

const HREFS = {
  knowledgeItems: (id) => `/knowledge/${id}`,
  internships: (id) => experienceHref('internships', id),
  projects: (id) => experienceHref('projects', id),
  coffeeChats: (id) => `/coffee-chats/${id}`,
  opportunities: (id) => `/opportunities/${id}`,
}

/** Where a record of `collection` is shown, or null when it has no page. */
export const recordHref = (collection, id) => HREFS[collection]?.(id) ?? null
