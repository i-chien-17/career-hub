/**
 * Translation lookup (framework-free).
 *
 * Dictionary values are strings or plural objects:
 *   'Hello {name}'                       → interpolated with params
 *   { one: '{count} day', other: '{count} days' }
 *                                         → form chosen by Intl.PluralRules for params.count
 *
 * Missing keys fall back to the default locale's dictionary, then to
 * options.fallback, then to the key itself (so a gap is visible, never blank).
 */
import { DEFAULT_LOCALE, LOCALES, intlLocale } from './locales.js'

function lookup(dictionary, key) {
  let node = dictionary
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, part)) return undefined
    node = node[part]
  }
  return node
}

const isPluralNode = (node) => node !== null && typeof node === 'object' && typeof node.other === 'string'

const pluralRules = new Map()
function pluralCategory(locale, count) {
  if (!pluralRules.has(locale)) pluralRules.set(locale, new Intl.PluralRules(intlLocale(locale)))
  return pluralRules.get(locale).select(count)
}

/** Replaces {name} placeholders; unknown placeholders are left as is. */
export function interpolate(template, params = {}) {
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(params, name) && params[name] !== undefined && params[name] !== null ? String(params[name]) : match,
  )
}

function resolve(locale, key, params) {
  const node = lookup(LOCALES[locale]?.dictionary ?? {}, key)
  if (typeof node === 'string') return node
  if (isPluralNode(node)) {
    const count = Number(params?.count)
    return node[pluralCategory(locale, Number.isFinite(count) ? count : 0)] ?? node.other
  }
  return undefined
}

/** Whether `key` has a value in `locale` (no fallback). */
export function hasTranslation(locale, key) {
  return resolve(locale, key, { count: 0 }) !== undefined
}

/**
 * @param {string} locale
 * @param {string} key dot path, e.g. 'nav.opportunities'
 * @param {Record<string, unknown>} [params]
 * @param {{ fallback?: string }} [options]
 */
export function translate(locale, key, params, { fallback } = {}) {
  const template = resolve(locale, key, params) ?? (locale !== DEFAULT_LOCALE ? resolve(DEFAULT_LOCALE, key, params) : undefined)
  if (template === undefined) {
    if (import.meta.env?.DEV && fallback === undefined) console.warn(`[i18n] Missing translation: ${key}`)
    return fallback ?? key
  }
  return interpolate(template, params)
}
