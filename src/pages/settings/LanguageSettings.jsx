import { Languages } from 'lucide-react'
import { useId } from 'react'
import { LOCALES, SUPPORTED_LOCALES } from '../../i18n/locales.js'
import { useI18n } from '../../i18n/useI18n.js'

/** Settings → Language (V0.3 §3.1). Saved in shared meta; workspace data is untouched. */
export default function LanguageSettings() {
  const { locale, setLocale, t } = useI18n()
  const name = useId()
  return (
    <section className="card settings-section" aria-labelledby="settings-language" id="language-section">
      <h2 id="settings-language" className="section-title">
        <Languages size={18} aria-hidden="true" />
        {t('language.settingsTitle')}
      </h2>
      <p className="settings-action-text">{t('language.settingsDescription')}</p>
      <div className="segmented language-options" role="radiogroup" aria-labelledby="settings-language">
        {SUPPORTED_LOCALES.map((code) => (
          <label key={code} className="segmented-option" lang={code}>
            <input type="radio" name={name} value={code} checked={locale === code} onChange={() => setLocale(code)} />
            <span>{LOCALES[code].name}</span>
          </label>
        ))}
      </div>
    </section>
  )
}
