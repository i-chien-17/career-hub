import { useId } from 'react'
import { t } from '../../i18n/index.js'

/**
 * Compact select for list filters. The first option ("All …") has value "";
 * pass allLabel={null} to omit it (e.g. a sort selector).
 * options: [{ value, label }]; `onChange` receives the string value.
 */
export default function FilterSelect({ label, value, onChange, options, allLabel = t('common.all') }) {
  const id = useId()
  return (
    <div className="filter-select">
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <select
        id={id}
        className="select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {allLabel !== null && <option value="">{allLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
