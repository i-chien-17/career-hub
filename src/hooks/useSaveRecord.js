import { useToast } from '../state/useToast.js'
import { useWorkspace } from '../state/useWorkspace.js'

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * Shared create/update flow for record forms:
 * validation errors stay in the form; success shows a toast.
 *
 * const save = useSaveRecord('projects', 'project')
 * if (save(form, record)) onClose()
 *
 * Returns the saved record (truthy) or false.
 */
export function useSaveRecord(collection, noun) {
  const { createRecord, updateRecord } = useWorkspace()
  const { showToast } = useToast()

  return (form, record) => {
    const input = form.toInput()
    const result = record ? updateRecord(collection, record.id, input) : createRecord(collection, input)
    if (result.notFound) {
      form.applyResult({
        ok: false,
        errors: [],
        message: `This ${noun} was deleted in another tab, so it can no longer be saved. Copy anything you need, then cancel.`,
      })
      return false
    }
    if (!form.applyResult(result)) return false
    const message = !record ? `${capitalize(noun)} added.` : result.changed === false ? 'No changes to save.' : `${capitalize(noun)} saved.`
    showToast({ message })
    return result.record ?? true
  }
}
