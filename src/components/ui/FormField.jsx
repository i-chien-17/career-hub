import { AlertCircle } from 'lucide-react'
import { Children, cloneElement, useId } from 'react'

/**
 * Label + one control + optional hint + optional validation error.
 * Wires id, aria-describedby, aria-invalid, and aria-required onto the child control.
 * Forms use custom validation (noValidate), so `required` maps to aria-required only.
 *
 * Usage:
 *   <FormField label="Company" required error={errors.company}>
 *     <input className="input" value={...} onChange={...} />
 *   </FormField>
 */
export default function FormField({ label, hint, error, required = false, className = '', children }) {
  const autoId = useId()
  const child = Children.only(children)
  const id = child.props.id ?? autoId
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy =
    [child.props['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined

  const control = cloneElement(child, {
    id,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : undefined,
    'aria-required': required || undefined,
  })

  return (
    <div className={`form-field${error ? ' form-field--invalid' : ''} ${className}`.trim()}>
      <label className="form-label" htmlFor={id}>
        {label}
        {required && (
          <span className="form-required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {control}
      {hint && (
        <p id={hintId} className="form-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="form-error">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
