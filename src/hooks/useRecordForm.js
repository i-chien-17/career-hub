import { useCallback, useRef, useState } from 'react'
import { errorsByField } from '../data/validators.js'
import { localizeError } from '../i18n/errors.js'
import { fromFormValues, toFormValues } from '../utils/formValues.js'

/**
 * Form state for one record (create or edit).
 * Mount the form only while its modal is open so state starts fresh each time.
 *
 * const form = useRecordForm('opportunities', record, { multiline: [...] })
 * <input {...form.bind('company')} />
 * const result = createRecord('opportunities', form.toInput())
 * if (!form.applyResult(result)) return   // shows errors, focuses first invalid field
 */
export function useRecordForm(collection, record, { multiline = [], defaults = {} } = {}) {
  const [values, setValues] = useState(() => toFormValues(collection, record, { multiline, defaults }))
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const formRef = useRef(null)

  const setField = useCallback((field, value) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }, [])

  /** Props for a native input/select/textarea bound to `field`. */
  const bind = (field) => ({
    name: field,
    value: values[field],
    onChange: (event) => setField(field, event.target.value),
  })

  const toInput = () => fromFormValues(values, { multiline })

  /** Applies a create/update result. Returns true on success. */
  const applyResult = (result) => {
    if (result.ok) return true
    setErrors(errorsByField(result.errors ?? [], localizeError))
    setMessage(result.message ?? null)
    // Move focus to the first invalid field once it has re-rendered.
    requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus())
    return false
  }

  return { values, setField, bind, errors, message, applyResult, toInput, formRef }
}
