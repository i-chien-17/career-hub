/**
 * Built-in Coffee Chat questions (07 §3.4 A, 08 §5.2, D11/D17).
 *
 * Program constants, never stored in a workspace. Each has a stable `key`
 * (used for favourites and in Coffee Chat snapshots — never the translated
 * text) and a topic from QUESTION_TOPICS. The text lives in the i18n
 * dictionaries under `builtinQuestions.<key>` (D26: a new language only adds
 * a dictionary; the key-parity test makes sure every language has every
 * question).
 *
 * Keys must never be renamed or reused once released. Retire a question by
 * removing it here and from the dictionaries: Coffee Chat snapshots keep
 * their text as a fallback.
 */
import { has, t } from '../i18n/index.js'

const q = (key, topic) => Object.freeze({ key, topic })

export const BUILTIN_QUESTIONS = Object.freeze([
  q('career_path.journey', 'career_path'),
  q('career_path.turning_point', 'career_path'),
  q('career_path.first_job', 'career_path'),
  q('role.typical_day', 'role_responsibilities'),
  q('role.success', 'role_responsibilities'),
  q('role.misconception', 'role_responsibilities'),
  q('industry.trends', 'industry'),
  q('industry.entry', 'industry'),
  q('industry.outlook', 'industry'),
  q('culture.team', 'company_culture'),
  q('culture.thrive', 'company_culture'),
  q('culture.feedback', 'company_culture'),
  q('skills.most_useful', 'skills_and_development'),
  q('skills.learn_now', 'skills_and_development'),
  q('skills.keep_learning', 'skills_and_development'),
  q('recruiting.stand_out', 'recruiting_and_application'),
  q('recruiting.interview', 'recruiting_and_application'),
  q('recruiting.mistakes', 'recruiting_and_application'),
  q('advice.earlier', 'career_advice'),
  q('advice.next_step', 'career_advice'),
  q('advice.who_else', 'career_advice'),
  q('other.resources', 'other'),
  q('other.stay_in_touch', 'other'),
  q('other.anything_else', 'other'),
])

const BY_KEY = new Map(BUILTIN_QUESTIONS.map((question) => [question.key, question]))

/** The built-in question with this key, or undefined (e.g. retired). */
export const getBuiltinQuestion = (key) => BY_KEY.get(key)

export const isBuiltinQuestionKey = (key) => BY_KEY.has(key)

/** Text of a built-in question in the active interface language. */
export const builtinQuestionText = (key) => t(`builtinQuestions.${key}`)

/**
 * Display text for one entry of coffeeChats.selectedQuestions (D17):
 * built-in questions follow the interface language; custom and chat-only
 * questions — and built-in ones that no longer exist — show their snapshot.
 */
export function selectedQuestionText(entry) {
  const key = entry?.builtinKey
  return key && BY_KEY.has(key) && has(`builtinQuestions.${key}`) ? builtinQuestionText(key) : (entry?.text ?? '')
}
