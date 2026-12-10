import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { createStorageService } from '../services/storageService.js'
import { LocaleContext } from './LocaleContext.js'
import { isSupportedLocale, setActiveLocale, translate } from './index.js'
import { readLocale, saveLocale } from './localeStore.js'

function browserLanguages() {
  if (typeof navigator === 'undefined') return []
  return navigator.languages?.length ? navigator.languages : [navigator.language]
}

/**
 * Owns the interface language (V0.3 §3.1).
 *
 * - Initial language: meta.locale when the user chose one, otherwise the
 *   browser language (not saved until the user chooses).
 * - setLocale saves meta.locale (shared by Personal and Demo, never exported)
 *   and touches no workspace data.
 * - Keeps <html lang> and the module-level active locale (used by t() in
 *   framework-free code) in sync.
 * - Another tab changing the language is followed here too.
 */
export default function LocaleProvider({ children, service: injectedService, languages }) {
  const service = useMemo(() => injectedService ?? createStorageService(), [injectedService])
  const [locale, setLocaleState] = useState(() => readLocale(service, languages ?? browserLanguages()))

  // Set before children render so t() in plain modules matches this render.
  setActiveLocale(locale)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(
    () =>
      service.subscribe(({ name }) => {
        if (name !== 'meta' && name !== 'all') return
        const stored = service.readMeta().locale
        if (stored) setLocaleState(stored)
      }),
    [service],
  )

  const setLocale = useCallback(
    (next) => {
      if (!isSupportedLocale(next)) return false
      // Meta is a convenience: a failed write still switches for this session.
      saveLocale(service, next)
      setLocaleState(next)
      return true
    },
    [service],
  )

  const value = useMemo(
    () => ({ locale, setLocale, t: (key, params, options) => translate(locale, key, params, options) }),
    [locale, setLocale],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

/**
 * Remounts its children when the language changes, so components that format
 * text through plain functions (not the hook) re-render in the new language.
 * Placed around the routed app, below the workspace and toast providers, so
 * workspace state and visible toasts are kept.
 */
export function LocaleBoundary({ children }) {
  return (
    <LocaleContext.Consumer>{({ locale }) => <Fragment key={locale}>{children}</Fragment>}</LocaleContext.Consumer>
  )
}
