import { Plus, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { entityOptions, findSameName, recordName, recordsByIds } from '../../selectors/taxonomy.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'
import Button from '../ui/Button.jsx'

/**
 * Choose Industries, Companies, Roles, Contacts or Knowledge items inside a
 * record form (V0.4 FR-KT-09, D2, FR-CM-05/06, FR-CH-06).
 *
 * multiple: value is an id array (refList), shown as removable chips with a
 *   select that adds one more; otherwise value is one id or '' (ref).
 * "New …" creates the entity right away with just its name (its own save and
 *   toast), then selects it. If the name already exists (FR-KT-10), the picker
 *   offers to select the existing one instead; creating a second one with the
 *   same name is still allowed.
 *
 * creatable={false} hides "New …" (knowledge items need more than a name).
 * onCreated(record) runs after an inline create, before onChange (the new
 *   record is not in the caller's workspace snapshot until the next render).
 *
 * Ids whose record no longer exists (deleted in another tab) are not shown and
 * are dropped from the value on the next change.
 */
export default function EntityPicker({ collection, multiple = false, creatable = true, value, onChange, onCreated, label, hint, error }) {
  const { workspace, createRecord } = useWorkspace()
  const { showToast } = useToast()
  const baseId = useId()
  const nameRef = useRef(null)
  const newButtonRef = useRef(null)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [createError, setCreateError] = useState('')

  const selectedIds = multiple ? recordsByIds(workspace, collection, value).map((r) => r.id) : value && workspace[collection].some((r) => r.id === value) ? [value] : []
  const noun = t(`records.noun.${collection}`)
  const selectId = `${baseId}-select`
  const hintId = hint ? `${baseId}-hint` : undefined
  const errorId = error ? `${baseId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  const sameName = findSameName(workspace, collection, name)

  const select = (id) => onChange(multiple ? [...selectedIds.filter((x) => x !== id), id] : id)
  const remove = (id) => onChange(selectedIds.filter((x) => x !== id))

  const closeCreate = () => {
    setCreating(false)
    setName('')
    setCreateError('')
    requestAnimationFrame(() => newButtonRef.current?.focus())
  }

  const create = (force = false) => {
    if (!name.trim()) {
      setCreateError(t('taxonomy.picker.nameRequired'))
      nameRef.current?.focus()
      return
    }
    if (sameName.length && !force) return // the hint offers "select" or "create anyway"
    const result = createRecord(collection, { name })
    if (!result.ok) {
      setCreateError(result.message ?? result.errors?.[0]?.message ?? t('taxonomy.picker.createFailed'))
      return
    }
    showToast({ message: t('saveRecord.added', { title: t(`records.title.${collection}`) }) })
    onCreated?.(result.record)
    select(result.record.id)
    closeCreate()
  }

  const chooseExisting = (id) => {
    select(id)
    closeCreate()
  }

  const options = entityOptions(workspace, collection, { exclude: multiple ? selectedIds : [] })

  return (
    <div className={`form-field entity-picker${error ? ' form-field--invalid' : ''}`}>
      <label className="form-label" htmlFor={selectId}>
        {label}
      </label>

      {multiple && selectedIds.length > 0 && (
        <ul className="tag-list entity-picker-chips" aria-label={t('taxonomy.picker.selected', { label })}>
          {recordsByIds(workspace, collection, selectedIds).map((record) => (
            <li key={record.id} className="tag tag--editable">
              {recordName(record, collection)}
              <button
                type="button"
                className="tag-remove"
                aria-label={t('taxonomy.picker.remove', { name: recordName(record, collection) })}
                onClick={() => remove(record.id)}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="entity-picker-row">
        <select
          id={selectId}
          className="select"
          value={multiple ? '' : (selectedIds[0] ?? '')}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            const id = event.target.value
            if (multiple) {
              if (id) select(id)
            } else onChange(id)
          }}
        >
          <option value="">{multiple ? t('taxonomy.picker.choose', { noun }) : t('taxonomy.picker.none')}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {creatable && !creating && (
          <Button ref={newButtonRef} size="sm" icon={Plus} onClick={() => setCreating(true)}>
            {t('taxonomy.picker.new', { noun })}
          </Button>
        )}
      </div>

      {creating && (
        <div className="entity-picker-create" role="group" aria-label={t('taxonomy.picker.new', { noun })}>
          <label className="form-label" htmlFor={`${baseId}-name`}>
            {t('taxonomy.picker.nameLabel', { noun })}
          </label>
          <div className="entity-picker-row">
            <input
              ref={nameRef}
              id={`${baseId}-name`}
              className="input"
              autoComplete="off"
              autoFocus
              value={name}
              aria-invalid={createError ? true : undefined}
              aria-describedby={createError ? `${baseId}-name-error` : sameName.length ? `${baseId}-name-same` : undefined}
              onChange={(event) => {
                setName(event.target.value)
                setCreateError('')
              }}
              onKeyDown={(event) => {
                // Enter creates here instead of submitting the whole record form.
                if (event.key === 'Enter') {
                  event.preventDefault()
                  create()
                } else if (event.key === 'Escape') {
                  event.preventDefault()
                  event.stopPropagation()
                  closeCreate()
                }
              }}
            />
            {!sameName.length && (
              <Button size="sm" variant="primary" onClick={() => create()}>
                {t('taxonomy.picker.create')}
              </Button>
            )}
            <Button size="sm" onClick={closeCreate}>
              {t('common.cancel')}
            </Button>
          </div>
          {sameName.length > 0 && (
            <div id={`${baseId}-name-same`} className="entity-picker-same" role="status">
              <p className="form-hint">{t('taxonomy.sameName', { noun, name: sameName[0].name })}</p>
              <div className="entity-picker-row">
                <Button size="sm" variant="primary" onClick={() => chooseExisting(sameName[0].id)}>
                  {t('taxonomy.picker.useExisting')}
                </Button>
                <Button size="sm" onClick={() => create(true)}>
                  {t('taxonomy.picker.createAnyway')}
                </Button>
              </div>
            </div>
          )}
          {createError && (
            <p id={`${baseId}-name-error`} className="form-error">
              {createError}
            </p>
          )}
        </div>
      )}

      {hint && (
        <p id={hintId} className="form-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}
