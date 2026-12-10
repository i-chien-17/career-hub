import { useToast } from '../state/useToast.js'
import { useWorkspace } from '../state/useWorkspace.js'
import { t } from '../i18n/index.js'

/**
 * Shared create/update flow for record forms:
 * validation errors stay in the form; success shows a toast.
 *
 * const save = useSaveRecord('projects')
 * if (save(form, record)) onClose()
 *
 * Returns the saved record (truthy) or false.
 */
export function useSaveRecord(collection) {
  const { createRecord, updateRecord } = useWorkspace()
  const { showToast } = useToast()

  return (form, record) => {
    const input = form.toInput()
    const result = record ? updateRecord(collection, record.id, input) : createRecord(collection, input)
    if (result.notFound) {
      form.applyResult({
        ok: false,
        errors: [],
        message: t('saveRecord.deletedElsewhere', { noun: t(`records.noun.${collection}`) }),
      })
      return false
    }
    if (!form.applyResult(result)) return false
    const title = t(`records.title.${collection}`)
    const message = !record
      ? t('saveRecord.added', { title })
      : result.changed === false
        ? t('saveRecord.noChanges')
        : t('saveRecord.saved', { title })
    showToast({ message })
    return result.record ?? true
  }
}
