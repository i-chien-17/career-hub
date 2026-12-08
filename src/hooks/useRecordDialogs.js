import { useState } from 'react'
import { useWorkspace } from '../state/useWorkspace.js'

/**
 * View / add / edit / delete dialog state for one collection, for list
 * pages without a dedicated detail route (Experience Hub tabs).
 * The viewed record is looked up by id on every render, so it shows edits
 * immediately and closes by itself if the record disappears (e.g. another tab).
 *
 * Optional `view: { id, setId }` keeps the viewed id outside (e.g. in the URL,
 * so other pages can link to a record's view).
 */
export function useRecordDialogs(collection, { view } = {}) {
  const { workspace } = useWorkspace()
  const [localViewingId, setLocalViewingId] = useState(null)
  const viewingId = view ? view.id : localViewingId
  const setViewingId = view ? view.setId : setLocalViewingId
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new, object: edit
  const [deleting, setDeleting] = useState(null)

  const viewing = viewingId ? (workspace[collection].find((r) => r.id === viewingId) ?? null) : null

  return {
    viewing,
    openView: (record) => setViewingId(record.id),
    closeView: () => setViewingId(null),

    formOpen: formRecord !== undefined,
    formRecord: formRecord ?? null,
    openCreate: () => setFormRecord(null),
    openEdit: (record) => {
      setViewingId(null)
      setFormRecord(record)
    },
    closeForm: () => setFormRecord(undefined),

    deleting,
    openDelete: (record) => {
      setViewingId(null)
      setDeleting(record)
    },
    closeDelete: () => setDeleting(null),
  }
}
