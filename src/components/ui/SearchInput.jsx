import { Search, X } from 'lucide-react'
import { useId } from 'react'

/**
 * Search box with a visually hidden label and a clear button.
 * `onChange` receives the string value.
 */
export default function SearchInput({ value, onChange, label = 'Search', placeholder = 'Search…' }) {
  const id = useId()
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
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          className="search-input-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
