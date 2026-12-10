/**
 * Supported interface languages (V0.3 §3.1, D19, D26).
 *
 * This registry is the only place that knows which languages exist. Adding a
 * language means adding one entry here plus its dictionary file (and, if
 * wanted, a Demo text pack in ./demo/); pages,
 * selectors, and the data layer only use translation keys and stored enum
 * values, so they do not change.
 */
import en from './dictionaries/en/index.js'
import zhTW from './dictionaries/zh-TW/index.js'
import zhTWDemo from './demo/zh-TW.js'

export const DEFAULT_LOCALE = 'en'

export const LOCALES = {
  en: {
    /** Shown in the language picker in its own language (never translated). */
    name: 'English',
    /** Short label for the compact top-bar picker. */
    shortName: 'EN',
    /** BCP 47 tag for Intl formatting and <html lang>. */
    intl: 'en-US',
    dictionary: en,
    /** Demo text pack; English is the base text in src/data/demoData.js. */
    demo: null,
    /** Browser language tags that select this locale. */
    matches: (tag) => tag === 'en' || tag.startsWith('en-'),
  },
  'zh-TW': {
    name: '繁體中文',
    shortName: '中文',
    intl: 'zh-TW',
    dictionary: zhTW,
    demo: zhTWDemo,
    // Traditional Chinese: Taiwan, Hong Kong, Macau, or an explicit Hant script (D19).
    // zh-CN / zh-SG / zh-Hans fall through to the default (English).
    matches: (tag) => ['zh-tw', 'zh-hk', 'zh-mo'].includes(tag) || tag.startsWith('zh-hant'),
  },
}

export const SUPPORTED_LOCALES = Object.keys(LOCALES)

export const isSupportedLocale = (value) => typeof value === 'string' && Object.hasOwn(LOCALES, value)

/** Intl tag for a locale (falls back to the default locale's tag). */
export const intlLocale = (locale) => (LOCALES[locale] ?? LOCALES[DEFAULT_LOCALE]).intl

/**
 * First-visit language from the browser's preferred languages (in order).
 * The first tag that a supported locale claims wins; otherwise English.
 * @param {readonly string[] | undefined} languages e.g. navigator.languages
 */
export function detectLocale(languages) {
  for (const raw of languages ?? []) {
    if (typeof raw !== 'string') continue
    const tag = raw.trim().toLowerCase().replace(/_/g, '-')
    const match = SUPPORTED_LOCALES.find((locale) => LOCALES[locale].matches(tag))
    if (match) return match
  }
  return DEFAULT_LOCALE
}
