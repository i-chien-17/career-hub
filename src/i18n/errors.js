/**
 * Display text for validation errors in the active language.
 *
 * Validators return { field, code, params, message } where message is
 * English. This turns code + params into the active language. Field labels
 * come from the dictionary (fields.<collection>.<field>, then
 * fields.common.<field>) and fall back to the validator's English label until
 * that label is translated.
 */
import { collectionFieldLabel } from '../data/validators.js'
import { has, t } from './index.js'

export function localizeFieldLabel(collection, field) {
  const english = collectionFieldLabel(collection, field)
  return t(`fields.${collection}.${field}`, {}, { fallback: t(`fields.common.${field}`, {}, { fallback: english }) })
}

/** @param {{ code?: string, params?: object, message?: string }} error */
export function localizeError(error) {
  if (!error?.code || !has(`validation.${error.code}`)) return error?.message ?? ''
  const params = { ...error.params }
  if (params.collection && params.field) params.label = localizeFieldLabel(params.collection, params.field)
  else if (params.dimension) params.label = t(`evaluation.dimensions.${params.dimension}`, {}, { fallback: params.label })
  if (params.target) params.target = t(`validation.referenceTargets.${params.target}`, {}, { fallback: params.target })
  return t(`validation.${error.code}`, params)
}
