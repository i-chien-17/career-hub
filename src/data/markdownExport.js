/**
 * Single-record Markdown export (V0.4 F08, §4.8). Pure: builds the text that
 * the preview shows and that is copied or downloaded — nothing else.
 *
 * - Only the record's own fields; no content from linked records and no
 *   system fields (id, timestamps).
 * - Empty fields are left out. Labels and option names follow the interface
 *   language; dates stay YYYY-MM-DD.
 * - The user's text is not changed: multi-line fields are written as they
 *   are. Only where a value starts a Markdown line on its own (the title, a
 *   list item, a question) is a leading character that would turn it into
 *   a heading, list, or quote escaped with a backslash (P8 decision ③).
 */
import { COFFEE_CHAT_STATUSES, KNOWLEDGE_CATEGORIES, MEETING_TYPES, READ_STATUSES, getLabel } from './schema.js'
import { collectionFieldLabel } from './validators.js'
import { selectedQuestionText } from '../config/coffeeChatQuestions.js'
import { chatQuestions, chatTitle } from '../selectors/coffeeChats.js'
import { sortedItems } from '../selectors/orderedItems.js'
import { t } from '../i18n/index.js'

export const MARKDOWN_EXPORT_COLLECTIONS = ['knowledgeItems', 'internships', 'projects', 'coffeeChats']

const isEmpty = (value) =>
  value === null || value === undefined || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && value.length === 0)

/**
 * Escapes only a line start that Markdown would read as structure — "# ",
 * ">", "- ", "+ ", "* ", "1. ", "1) " — so a one-line value stays plain text.
 * Anything else, including "#tag" or "-5", is left as it is.
 */
export function escapeLineStart(text) {
  return String(text).replace(/^(\s*)(#{1,6}(?=\s|$)|>|[+*-](?=\s|$)|\d{1,9}(?=[.)](?:\s|$)))/, (match, space, mark) =>
    /^\d/.test(mark) ? `${space}${mark}\\` : `${space}\\${mark}`,
  )
}

const ENUM_OPTIONS = {
  knowledgeItems: { category: KNOWLEDGE_CATEGORIES, readStatus: READ_STATUSES },
  coffeeChats: { meetingType: MEETING_TYPES, status: COFFEE_CHAT_STATUSES },
}

/** Display value for a one-line field (lists joined, options by name). */
function metaValue(collection, field, value) {
  const options = ENUM_OPTIONS[collection]?.[field]
  if (options) return getLabel(options, value)
  return Array.isArray(value) ? value.join(', ') : String(value)
}

const FORMATS = {
  knowledgeItems: {
    title: (r) => r.title,
    meta: ['category', 'readStatus', 'url', 'source', 'author', 'relatedRoles', 'relatedSkills', 'tags'],
    sections: ['summary', 'keyTakeaways', 'personalNotes'],
  },
  internships: {
    title: (r) => [r.company, r.position].filter(Boolean).join(' · '),
    meta: ['company', 'position', 'startDate', 'endDate', 'tools', 'skills', 'tags'],
    sections: ['description', 'responsibilities', 'problems', 'solutions', 'outcomes', 'reflection'],
  },
  projects: {
    title: (r) => r.name,
    meta: ['category', 'role', 'startDate', 'endDate', 'methods', 'tools', 'skills', 'githubUrl', 'demoUrl', 'tags'],
    sections: ['objective', 'contribution', 'results', 'reflection'],
  },
  coffeeChats: {
    title: (r) => chatTitle(r),
    meta: ['contactName', 'company', 'jobTitle', 'meetingDate', 'meetingTime', 'meetingType', 'status'],
    sections: ['questions', 'generalNotes', 'keyTakeaways', 'reflection', 'followUps', 'followUpActions'],
  },
}

/** Body of one section, or '' when it has nothing. */
function sectionBody(collection, record, key) {
  if (collection === 'coffeeChats' && key === 'questions') {
    return chatQuestions(record)
      .map((entry) => {
        const answer = entry.answer?.trim() ? entry.answer : ''
        return [`### ${escapeLineStart(selectedQuestionText(entry))}`, answer].filter(Boolean).join('\n\n')
      })
      .join('\n\n')
  }
  if (collection === 'coffeeChats' && key === 'followUps') {
    return sortedItems(record.followUps)
      .map((item) => `- [${item.done ? 'x' : ' '}] ${escapeLineStart(item.text)}`)
      .join('\n')
  }
  const value = record[key]
  if (isEmpty(value)) return ''
  if (Array.isArray(value)) return value.map((item) => `- ${escapeLineStart(item)}`).join('\n')
  return String(value)
}

const sectionTitle = (collection, key) =>
  collection === 'coffeeChats' && (key === 'questions' || key === 'followUps') ? t(`markdownExport.sections.${key}`) : collectionFieldLabel(collection, key)

/** The Markdown for one record of `collection`, ending with a newline. */
export function recordToMarkdown(collection, record) {
  const format = FORMATS[collection]
  if (!format) throw new Error(`No Markdown export for ${collection}`)
  const title = format.title(record)?.trim() || t(`markdownExport.types.${collection}`)
  const blocks = [`# ${escapeLineStart(title)}`]

  const meta = format.meta
    .filter((field) => !isEmpty(record[field]))
    .map((field) => `- **${collectionFieldLabel(collection, field)}:** ${metaValue(collection, field, record[field])}`)
  if (meta.length) blocks.push(meta.join('\n'))

  for (const key of format.sections) {
    const body = sectionBody(collection, record, key)
    if (body.trim()) blocks.push(`## ${sectionTitle(collection, key)}\n\n${body}`)
  }
  return `${blocks.join('\n\n')}\n`
}

/**
 * A safe file name from the record's title: characters not allowed in file
 * names are removed, other text (including Chinese) is kept, at most 80
 * characters, with ".md". Falls back to the record type.
 */
export function markdownFileName(collection, record) {
  const title = FORMATS[collection].title(record) ?? ''
  const cleaned = title
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ') // tabs and line breaks too
    .trim()
    .replace(/^\.+|\.+$/g, '')
  const base = [...cleaned].slice(0, 80).join('').trim() || t(`markdownExport.types.${collection}`)
  return `${base}.md`
}
