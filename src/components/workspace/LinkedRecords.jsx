import { Link2, Plus, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../ui/Button.jsx'
import FormField from '../ui/FormField.jsx'
import { t } from '../../i18n/index.js'

/**
 * List of linked records with inline Add / Remove (V0.2 §3.2).
 * Used on both sides of Knowledge–Experience links.
 *
 * items:   { key, href, label, meta? }[]
 * groups:  { group?, options: { value, label }[] }[]  — choices for the picker
 * onAdd(value) / onRemove(key) return true when saved.
 * headingLevel: 2 on a page card, 3 inside a record view modal.
 */
export default function LinkedRecords({
  title,
  headingLevel = 2,
  items,
  groups,
  addLabel,
  selectLabel,
  emptyText,
  noOptionsText,
  onAdd,
  onRemove,
  className = '',
}) {
  const headingId = useId()
  const addRef = useRef(null)
  const [adding, setAdding] = useState(false)
  const [choice, setChoice] = useState('')
  const [error, setError] = useState('')
  const Heading = `h${headingLevel}`
  const hasOptions = groups.some((group) => group.options.length > 0)

  const close = () => {
    setAdding(false)
    setChoice('')
    setError('')
    // The picker is gone; return focus to the button that opened it.
    requestAnimationFrame(() => addRef.current?.focus())
  }

  const submit = (event) => {
    event.preventDefault()
    if (!choice) {
      setError(t('common.selectToLink'))
      return
    }
    if (onAdd(choice)) close()
  }

  const remove = (key) => {
    if (onRemove(key)) addRef.current?.focus()
  }

  return (
    <section className={`linked-records ${className}`.trim()} aria-labelledby={headingId}>
      <div className="section-heading-row">
        <Heading id={headingId} className="section-title">
          {title}
        </Heading>
        {!adding && (
          <Button ref={addRef} size="sm" icon={Plus} onClick={() => setAdding(true)}>
            {addLabel}
          </Button>
        )}
      </div>

      {adding &&
        (hasOptions ? (
          <form className="link-picker" onSubmit={submit} noValidate>
            <FormField label={selectLabel} error={error} className="link-picker-field">
              <select
                className="select"
                value={choice}
                autoFocus
                onChange={(event) => {
                  setChoice(event.target.value)
                  setError('')
                }}
              >
                <option value="">{t('common.select')}</option>
                {groups.map(({ group, options }) =>
                  group ? (
                    <optgroup key={group} label={group}>
                      {options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : (
                    options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))
                  ),
                )}
              </select>
            </FormField>
            <div className="link-picker-actions">
              <Button onClick={close}>{t('common.cancel')}</Button>
              <Button type="submit" variant="primary" icon={Link2}>
                {t('common.link')}
              </Button>
            </div>
          </form>
        ) : (
          <div className="link-picker link-picker--empty" role="status">
            <p className="text-muted">{noOptionsText}</p>
            <Button size="sm" onClick={close} autoFocus>
              {t('common.close')}
            </Button>
          </div>
        ))}

      {items.length > 0 ? (
        <ul className="related-list">
          {items.map((item) => (
            <li key={item.key}>
              <span className="linked-record-main">
                <Link className="related-title" to={item.href}>
                  {item.label}
                </Link>
                {item.meta && <span className="text-muted">{item.meta}</span>}
              </span>
              <Button
                size="sm"
                variant="ghost"
                icon={X}
                aria-label={t('common.removeLinkTo', { name: item.label })}
                title={t('common.removeLink')}
                onClick={() => remove(item.key)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted linked-records-empty">{emptyText}</p>
      )}
    </section>
  )
}
