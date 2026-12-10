import { X } from 'lucide-react'
import { useRef, useState } from 'react'
import { addTags, removeTagAt } from './tagUtils.js'
import { t } from '../../i18n/index.js'

/**
 * Edits a string array as chips (02 §B2 TagInput fields).
 * - Enter or comma adds the typed text (comma also works on mobile keyboards via onChange).
 * - Pasting comma/newline-separated text adds several items.
 * - Backspace on an empty input removes the last chip.
 * - Leaving the field adds any pending text, so typed input is not lost.
 * - Case-insensitive duplicates are ignored.
 * Receives id / aria-* from FormField and forwards them to the text input.
 */
export default function TagInput({
  value = [],
  onChange,
  placeholder = t('common.tagPlaceholder'),
  id,
  disabled = false,
  ...ariaProps
}) {
  const [draft, setDraft] = useState('')
  const inputRef = useRef(null)

  const commit = (raw) => {
    const next = addTags(value, raw)
    if (next !== value) onChange(next)
    setDraft('')
  }

  const handleChange = (event) => {
    const text = event.target.value
    const lastComma = text.lastIndexOf(',')
    if (lastComma === -1) {
      setDraft(text)
      return
    }
    // Commit everything before the last comma; keep the remainder as the draft.
    const next = addTags(value, text.slice(0, lastComma))
    if (next !== value) onChange(next)
    setDraft(text.slice(lastComma + 1))
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault() // never submit the surrounding form from here
      if (draft.trim()) commit(draft)
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  const handlePaste = (event) => {
    const text = event.clipboardData.getData('text')
    if (/[,\n]/.test(text)) {
      event.preventDefault()
      commit(`${draft},${text}`)
    }
  }

  const handleBlur = () => {
    if (draft.trim()) commit(draft)
  }

  return (
    // Clicking empty space in the box focuses the text input (mouse convenience only).
    <div
      className={`tag-input${disabled ? ' is-disabled' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault()
          inputRef.current?.focus()
        }
      }}
    >
      {value.length > 0 && (
        <ul className="tag-input-list">
          {value.map((tag, index) => (
            <li key={tag} className="tag tag--editable">
              <span>{tag}</span>
              <button
                type="button"
                className="tag-remove"
                onClick={() => onChange(removeTagAt(value, index))}
                aria-label={t('common.removeTag', { tag })}
                disabled={disabled}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={inputRef}
        id={id}
        type="text"
        className="tag-input-field"
        value={draft}
        placeholder={value.length ? '' : placeholder}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={handleBlur}
        disabled={disabled}
        autoComplete="off"
        {...ariaProps}
      />
    </div>
  )
}
