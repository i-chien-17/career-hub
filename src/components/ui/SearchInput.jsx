import { Search, X } from 'lucide-react'
import { useId } from 'react'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import { t } from '../../i18n/index.js'

/** Below this width a long placeholder (listing the searched fields) gets cut off. */
const NARROW = '(max-width: 640px)'

/**
 * Search box with a visually hidden label and a clear button.
 * `onChange` receives the string value. On narrow screens the placeholder
 * falls back to the short label (e.g. "Search events…") so it is not cut off.
 */
export default function SearchInput({ value, onChange, label = t('common.search'), placeholder = t('common.searchPlaceholder') }) {
  const id = useId()
  const narrow = useMediaQuery(NARROW)
  return (
    <div className="search-input">
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <Search className="search-input-icon" size={16} aria-hidden="true" />
      <input
        id={id}
        type="search"
        className="input search-input-field"
        value={value}
        placeholder={narrow ? `${label}…` : placeholder}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          className="search-input-clear"
          onClick={() => onChange('')}
          aria-label={t('common.clearSearch')}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
