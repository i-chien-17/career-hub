/**
 * Coffee Chat logic (pure, V0.3 §3.4): chat list query, the question bank
 * (built-in + custom), and edits to a chat's selected questions.
 */
import { BUILTIN_QUESTIONS, builtinQuestionText, selectedQuestionText } from '../config/coffeeChatQuestions.js'
import { COFFEE_CHAT_STATUSES, QUESTION_TOPICS } from '../data/schema.js'
import { t } from '../i18n/index.js'
import { createId } from '../utils/id.js'

/* ------------------------------------------------------------------ */
/* Chats list                                                          */
/* ------------------------------------------------------------------ */

const CHAT_STATUSES = new Set(COFFEE_CHAT_STATUSES.map((s) => s.value))
const TOPICS = new Set(QUESTION_TOPICS.map((s) => s.value))

export const DEFAULT_CHAT_QUERY = { q: '', status: '' }

export function parseChatQuery(params) {
  const status = params.get('status')
  return { q: params.get('q') ?? '', status: status && CHAT_STATUSES.has(status) ? status : '' }
}

export const hasActiveChatFilters = (query) => Boolean(query.q.trim() || query.status)

const searchTerms = (q) => q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)

/**
 * Every search term must appear in the contact, company, job title, a question
 * (as displayed), an answer, the reflection, the follow-up notes, or (V0.4)
 * the general notes, key takeaways, or follow-ups.
 */
export function filterChats(chats, query) {
  const terms = searchTerms(query.q)
  return chats.filter((chat) => {
    if (query.status && chat.status !== query.status) return false
    if (terms.length === 0) return true
    const haystack = [
      chat.contactName,
      chat.company,
      chat.jobTitle,
      chat.reflection,
      chat.followUpActions,
      chat.generalNotes,
      ...(chat.keyTakeaways ?? []),
      ...(chat.followUps ?? []).map((item) => item.text),
      ...chat.selectedQuestions.flatMap((entry) => [selectedQuestionText(entry), entry.answer]),
    ]
      .filter(Boolean)
      .join('\n')
      .toLocaleLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}

/** Latest meeting first (date, then time; no time sorts after timed ones that day), then newest record. */
export function sortChats(chats) {
  return [...chats].sort(
    (a, b) =>
      b.meetingDate.localeCompare(a.meetingDate) ||
      (b.meetingTime ?? '').localeCompare(a.meetingTime ?? '') ||
      String(b.createdAt).localeCompare(String(a.createdAt)),
  )
}

/** "Mei Lin · Harborview Consulting", or whichever part exists, or a generic name. */
export function chatTitle(chat) {
  const parts = [chat.contactName, chat.company].filter(Boolean)
  return parts.length ? parts.join(' · ') : t('coffeeChats.untitled')
}

/** Selected questions in display order. */
export const chatQuestions = (chat) => [...(chat.selectedQuestions ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)

/** { answered, total } for a chat's questions. */
export function answeredCount(chat) {
  const questions = chat.selectedQuestions ?? []
  return { total: questions.length, answered: questions.filter((q) => q.answer && q.answer.trim()).length }
}

/* ------------------------------------------------------------------ */
/* Question bank                                                       */
/* ------------------------------------------------------------------ */

export const BANK_VIEWS = ['all', 'favorites', 'builtin', 'custom']

export const DEFAULT_BANK_QUERY = { q: '', topic: '', show: 'all' }

export function parseBankQuery(params) {
  const topic = params.get('topic')
  const show = params.get('show')
  return {
    q: params.get('q') ?? '',
    topic: topic && TOPICS.has(topic) ? topic : '',
    show: BANK_VIEWS.includes(show) ? show : 'all',
  }
}

export const hasActiveBankFilters = (query) => Boolean(query.q.trim() || query.topic || query.show !== 'all')

/**
 * Built-in and custom questions as one list:
 * { id, source: 'builtin' | 'custom', key?, record?, text, topic, favorite }.
 * Built-in text follows the interface language; custom text is shown as written.
 * Order: topic order, then built-in (in bank order), then custom (oldest first).
 */
export function listBankQuestions(workspace) {
  const favorites = new Set(workspace.settings?.favoriteBuiltinQuestionKeys ?? [])
  const builtin = BUILTIN_QUESTIONS.map((question) => ({
    id: `builtin:${question.key}`,
    source: 'builtin',
    key: question.key,
    text: builtinQuestionText(question.key),
    topic: question.topic,
    favorite: favorites.has(question.key),
  }))
  const custom = [...workspace.coffeeChatQuestions]
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .map((record) => ({ id: record.id, source: 'custom', record, text: record.text, topic: record.topic, favorite: record.favorite }))
  const topicRank = new Map(QUESTION_TOPICS.map((topic, index) => [topic.value, index]))
  const rank = (item) => topicRank.get(item.topic) ?? QUESTION_TOPICS.length
  // Stable sort keeps built-in before custom within a topic.
  return [...builtin, ...custom].sort((a, b) => rank(a) - rank(b))
}

export function filterBankQuestions(items, query) {
  const terms = searchTerms(query.q)
  return items.filter((item) => {
    if (query.topic && item.topic !== query.topic) return false
    if (query.show === 'favorites' && !item.favorite) return false
    if ((query.show === 'builtin' || query.show === 'custom') && item.source !== query.show) return false
    const text = item.text.toLocaleLowerCase()
    return terms.every((term) => text.includes(term))
  })
}

/** [{ topic, items }] in topic order, skipping empty topics. */
export function groupByTopic(items) {
  return QUESTION_TOPICS.map((topic) => ({ topic: topic.value, items: items.filter((item) => item.topic === topic.value) })).filter(
    (group) => group.items.length > 0,
  )
}

/* ------------------------------------------------------------------ */
/* A chat's selected questions                                         */
/* ------------------------------------------------------------------ */

const normalizeText = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().toLocaleLowerCase()

/** True when this bank question is already in the chat (built-in by key, custom by text). */
export function isInChat(chat, item) {
  return (chat.selectedQuestions ?? []).some((entry) =>
    item.source === 'builtin' ? entry.builtinKey === item.key : !entry.builtinKey && normalizeText(entry.text) === normalizeText(item.text),
  )
}

/** Renumbers sortOrder 0…n-1 in the given order. */
const renumber = (entries) => entries.map((entry, index) => (entry.sortOrder === index ? entry : { ...entry, sortOrder: index }))

/**
 * Snapshot of a bank question for a chat (08 §5.2): built-in questions keep
 * their key plus the current text as a fallback; custom ones keep their text
 * (later edits or deletion of the custom question do not change the chat).
 */
export function toSelectedEntry(item, newId = createId) {
  return { id: newId(), builtinKey: item.source === 'builtin' ? item.key : null, text: item.text, answer: null, sortOrder: 0 }
}

/** A question written only for this chat. */
export const chatOnlyEntry = (text, newId = createId) => ({ id: newId(), builtinKey: null, text: text.trim(), answer: null, sortOrder: 0 })

/** Appends entries after the existing questions. */
export const addEntries = (chat, entries) => renumber([...chatQuestions(chat), ...entries])

export const removeEntry = (chat, entryId) => renumber(chatQuestions(chat).filter((entry) => entry.id !== entryId))

/** Moves one question up or down; returns null when it cannot move. */
export function moveEntry(chat, entryId, direction) {
  const list = chatQuestions(chat)
  const index = list.findIndex((entry) => entry.id === entryId)
  const target = direction === 'up' ? index - 1 : index + 1
  if (index < 0 || target < 0 || target >= list.length) return null
  ;[list[index], list[target]] = [list[target], list[index]]
  return renumber(list)
}

/**
 * Applies { [entryId]: { answer?, text? } }. Text can only change for
 * questions that are not built-in (built-in text follows the language).
 */
export function applyEntryEdits(chat, edits) {
  return renumber(
    chatQuestions(chat).map((entry) => {
      const edit = edits[entry.id]
      if (!edit) return entry
      const next = { ...entry }
      if ('answer' in edit) next.answer = edit.answer.trim() ? edit.answer : null
      if ('text' in edit && !entry.builtinKey) next.text = edit.text
      return next
    }),
  )
}

/* ------------------------------------------------------------------ */
/* Follow-ups (V0.4 FR-CH-04): { id, text, done, sortOrder }           */
/* ------------------------------------------------------------------ */

export const chatFollowUps = (chat) => [...(chat.followUps ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)

/** Appends a follow-up; returns null for empty text. */
export function addFollowUp(chat, text, newId = createId) {
  if (!String(text ?? '').trim()) return null
  return renumber([...chatFollowUps(chat), { id: newId(), text: text.trim(), done: false, sortOrder: 0 }])
}

export const toggleFollowUp = (chat, itemId) =>
  renumber(chatFollowUps(chat).map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)))

export const removeFollowUp = (chat, itemId) => renumber(chatFollowUps(chat).filter((item) => item.id !== itemId))

/** Moves one follow-up up or down; returns null when it cannot move. */
export function moveFollowUp(chat, itemId, direction) {
  const list = chatFollowUps(chat)
  const index = list.findIndex((item) => item.id === itemId)
  const target = direction === 'up' ? index - 1 : index + 1
  if (index < 0 || target < 0 || target >= list.length) return null
  ;[list[index], list[target]] = [list[target], list[index]]
  return renumber(list)
}

/** Roadmap actions created from this chat (FR-CH-12), in creation order. */
export const chatRoadmapActions = (workspace, chatId) =>
  workspace.roadmapActions.filter((action) => action.coffeeChatId === chatId).sort((a, b) => a.createdAt.localeCompare(b.createdAt))

/**
 * Actions already created from this chat with the same title as the
 * follow-up (ignoring case and surrounding spaces). Adding it again creates
 * another action; the form warns instead of blocking (no link is stored on
 * the follow-up itself).
 */
export function existingActionsForFollowUp(workspace, chatId, text) {
  const key = String(text ?? '').trim().toLocaleLowerCase()
  if (!key) return []
  return chatRoadmapActions(workspace, chatId).filter((action) => action.title.trim().toLocaleLowerCase() === key)
}
