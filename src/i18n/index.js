/**
 * i18n entry point (V0.3 §3.1).
 *
 * The active locale is held here so framework-free code (formatters,
 * selectors, config) can translate with `t()` without knowing which language
 * is active. LocaleProvider sets it and remounts the app below it when it
 * changes, so every rendered string comes from one language.
 */
import { DEFAULT_LOCALE, isSupportedLocale } from './locales.js'
import { hasTranslation, translate } from './translate.js'

export { DEFAULT_LOCALE, LOCALES, SUPPORTED_LOCALES, detectLocale, intlLocale, isSupportedLocale } from './locales.js'
export { hasTranslation, interpolate, translate } from './translate.js'

let activeLocale = DEFAULT_LOCALE

export const getActiveLocale = () => activeLocale

/** Sets the active locale; unsupported values select the default. */
export function setActiveLocale(locale) {
  activeLocale = isSupportedLocale(locale) ? locale : DEFAULT_LOCALE
  return activeLocale
}

/** Translates with the active locale. */
export const t = (key, params, options) => translate(activeLocale, key, params, options)

/** Whether the active locale (or the default) has `key`. */
export const has = (key) => hasTranslation(activeLocale, key) || hasTranslation(DEFAULT_LOCALE, key)

/**
 * Option object whose `label` is translated on access, for option lists kept
 * in plain modules: option('updated', 'lists.sort.updated') → { value, label }.
 */
export const option = (value, key, extra = {}) => ({
  value,
  ...extra,
  get label() {
    return t(key)
  },
})
