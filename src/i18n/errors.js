/**
 * Display text for validation errors in the active language.
 *
 * Validators return { field, code, params, message }. The message is already
 * in the language that was active when validating; this re-renders it from
 * code + params so it always matches the current language.
 */
import { validationMessage } from '../data/validators.js'
import { has } from './index.js'

/** @param {{ code?: string, params?: object, message?: string }} error */
export function localizeError(error) {
  if (!error?.code || !has(`validation.${error.code}`)) return error?.message ?? ''
  return validationMessage(error.code, error.params)
}
