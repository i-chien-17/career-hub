import { createContext } from 'react'
import { DEFAULT_LOCALE } from './locales.js'
import { translate } from './translate.js'

/**
 * { locale, setLocale(locale) → boolean, t(key, params, options) }.
 * The default value (English, no switching) lets components render in tests
 * without a LocaleProvider.
 */
export const LocaleContext = createContext({
  locale: DEFAULT_LOCALE,
  setLocale: () => false,
  t: (key, params, options) => translate(DEFAULT_LOCALE, key, params, options),
})
