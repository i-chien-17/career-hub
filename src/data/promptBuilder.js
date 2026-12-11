/**
 * AI Prompt Builder (V0.4 F07, §4.7; D6): assembles a task prompt from a
 * template (src/config/promptTemplates.js) and the data sections the user
 * ticked. Pure: nothing is sent anywhere and nothing is saved — the user
 * copies the prompt and pastes the result back.
 */
import { collectionFieldLabel } from './validators.js'
import { getActiveLocale, t } from '../i18n/index.js'

/* ------------------------------------------------------------------ */
/* Formatting helpers used by the section builders                      */
/* ------------------------------------------------------------------ */

const isEmpty = (value) =>
  value === null || value === undefined || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && value.length === 0)

/** "Label: value" lines for the non-empty fields of a record (lists joined with "; "). */
export function fieldLines(collection, record, fields) {
  return fields
    .filter((field) => !isEmpty(record?.[field]))
    .map((field) => {
      const value = record[field]
      return `${collectionFieldLabel(collection, field)}: ${Array.isArray(value) ? value.join('; ') : value}`
    })
    .join('\n')
}

/** Joins blocks, skipping empty ones. */
export const joinBlocks = (blocks, separator = '\n\n') => blocks.filter((block) => block && block.trim()).join(separator)

/* ------------------------------------------------------------------ */
/* Sections and prompt                                                  */
/* ------------------------------------------------------------------ */

/**
 * The template's data sections for one record of `collection`, with their text.
 * available: false when the section has nothing to send (shown, not selectable).
 * @returns {{ key, label, text, available, locked, defaultOn, collections }[]}
 */
export function templateSections(template, workspace, record, collection = template.modules[0]) {
  return template.sections.map((section) => {
    const text = section.build(workspace, record, collection) ?? ''
    return {
      key: section.key,
      label: t(`prompts.sections.${section.key}`),
      text,
      available: Boolean(text.trim()),
      locked: Boolean(section.locked),
      defaultOn: section.defaultOn !== false,
      collections: section.collections,
    }
  })
}

/** Keys ticked by default: every available section unless it is off by default. */
export const defaultSelection = (sections) => sections.filter((s) => s.available && (s.defaultOn || s.locked)).map((s) => s.key)

/**
 * The full prompt in the active interface language.
 * selected: section keys to include (locked sections are always included).
 */
export function buildPromptText(template, sections, selected, { today } = {}) {
  const chosen = sections.filter((s) => s.available && (s.locked || selected.includes(s.key)))
  const rules = [...template.commonRules, ...template.rules]
  const lines = [
    t(`prompts.${template.id}.task`),
    '',
    t('prompts.common.rulesHeading'),
    ...rules.map((rule) => `- ${t(rule.includes('.') ? rule : `prompts.${template.id}.rules.${rule}`, { today, ...template.ruleParams })}`),
    `- ${t('prompts.common.language', { language: t(`prompts.common.languages.${getActiveLocale()}`) })}`,
    '',
    t('prompts.common.outputHeading'),
    template.output === 'json' ? template.outputInstructions() : t(`prompts.${template.id}.output`),
    '',
    t('prompts.common.dataHeading'),
  ]
  if (chosen.length === 0) lines.push(t('prompts.common.noData'))
  for (const section of chosen) lines.push('', `## ${section.label}`, section.text.trim())
  return lines.join('\n')
}

/** Identifies the selection a prompt was built from (to warn when it changes). */
export const selectionKey = (selected) => [...selected].sort().join(',')

/* ------------------------------------------------------------------ */
/* Text results (FR-AI-08)                                             */
/* ------------------------------------------------------------------ */

/**
 * Appends an AI result after a field's content. The original text is kept
 * exactly as it is, as a prefix; an empty field takes the result as is.
 * There is no replace.
 */
export function appendText(original, addition) {
  const extra = String(addition ?? '').trim()
  if (!extra) return original ?? ''
  if (original === null || original === undefined || !String(original).trim()) return extra
  return `${original}\n\n${extra}`
}
