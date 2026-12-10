import { useContext } from 'react'
import { LocaleContext } from './LocaleContext.js'

/**
 * Current language and translation function.
 *
 * const { t, locale, setLocale } = useI18n()
 * <h2>{t('language.settingsTitle')}</h2>
 */
export function useI18n() {
  return useContext(LocaleContext)
}
