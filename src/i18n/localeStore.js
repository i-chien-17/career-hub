/**
 * Language preference persistence (framework-free, V0.3 §3.1).
 * The preference lives in shared meta (not in either workspace, never exported).
 */
import { detectLocale, isSupportedLocale } from './locales.js'

/** Saved language, or the browser's language when none was chosen yet. */
export function readLocale(service, languages) {
  return service.readMeta().locale ?? detectLocale(languages)
}

/**
 * Saves the chosen language in meta, keeping the other meta fields.
 * Touches no workspace key.
 * @returns {{ ok: boolean, message?: string }}
 */
export function saveLocale(service, locale) {
  if (!isSupportedLocale(locale)) return { ok: false, message: `Unsupported language: ${locale}` }
  return service.writeMeta({ ...service.readMeta(), locale })
}
