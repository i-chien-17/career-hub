import { useContext } from 'react'
import { WorkspaceContext } from './WorkspaceContext.js'

/**
 * Access the active workspace and its actions. Pages use this instead of
 * touching storage (02 §C1).
 *
 * const { workspace, createRecord, updateRecord, deleteRecord } = useWorkspace()
 */
export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useWorkspace must be used inside <WorkspaceProvider>')
  return context
}
