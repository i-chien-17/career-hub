import { linkFieldFor, withLink } from '../selectors/knowledgeLinks.js'
import { useToast } from '../state/useToast.js'
import { useWorkspace } from '../state/useWorkspace.js'

/**
 * Adds or removes one Knowledge–Experience link (V0.2 §3.2, D7).
 * Only the knowledge item is updated (its updatedAt changes); the
 * internship or project is never modified.
 *
 * const setLink = useKnowledgeLink()
 * setLink(knowledgeId, 'internships', internshipId, true) → boolean saved
 */
export function useKnowledgeLink() {
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()

  return (knowledgeId, collection, experienceId, linked) => {
    const item = workspace.knowledgeItems.find((k) => k.id === knowledgeId)
    const field = linkFieldFor(collection)
    if (!item) {
      showToast({ type: 'error', message: 'This knowledge item no longer exists.' })
      return false
    }
    const result = updateRecord('knowledgeItems', knowledgeId, { [field]: withLink(item[field], experienceId, linked) })
    if (!result.ok) {
      const message = result.message ?? result.errors?.[0]?.message ?? 'The link could not be saved.'
      showToast({ type: 'error', message: `Could not save the link. ${message}` })
      return false
    }
    showToast({ message: linked ? 'Link added.' : 'Link removed.' })
    return true
  }
}
