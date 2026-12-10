import { Languages } from 'lucide-react'
import { LOCALES, SUPPORTED_LOCALES } from '../../i18n/locales.js'
import { useI18n } from '../../i18n/useI18n.js'

/**
 * Compact language picker for the top bar (V0.3 §3.1). Language names are
 * shown in their own language; the list comes from the locale registry.
 */
export default function LanguagePicker() {
  const { locale, setLocale, t } = useI18n()
  return (
    <label className="language-picker" title={t('language.pickerLabel')}>
      <Languages size={16} aria-hidden="true" />
      <span className="visually-hidden">{t('language.pickerLabel')}</span>
      <select className="language-picker-select" value={locale} onChange={(event) => setLocale(event.target.value)}>
        {SUPPORTED_LOCALES.map((code) => (
          <option key={code} value={code} lang={code}>
            {LOCALES[code].shortName}
          </option>
        ))}
      </select>
    </label>
  )
}
