import LinkedRecords from '../../components/workspace/LinkedRecords.jsx'
import { KNOWLEDGE_CATEGORIES, getLabel } from '../../data/schema.js'
import { useKnowledgeLink } from '../../hooks/useKnowledgeLink.js'
import { getLinkedKnowledge, linkableKnowledgeOptions } from '../../selectors/knowledgeLinks.js'
import { useWorkspace } from '../../state/useWorkspace.js'

/**
 * "Related knowledge" block inside an internship or project view (V0.2 §3.2).
 * Links are stored on the knowledge items; this record is never modified.
 */
export default function RelatedKnowledge({ collection, record }) {
  const { workspace } = useWorkspace()
  const setLink = useKnowledgeLink()
  const noun = collection === 'internships' ? 'internship' : 'project'

  return (
    <LinkedRecords
      className="linked-records--modal"
      headingLevel={3}
      title="Related knowledge"
      addLabel="Add Knowledge"
      selectLabel="Knowledge item"
      emptyText={`No knowledge items linked to this ${noun} yet.`}
      noOptionsText={
        workspace.knowledgeItems.length === 0
          ? 'There are no knowledge items yet. Add one in the Knowledge Library first.'
          : `All knowledge items are already linked to this ${noun}.`
      }
      items={getLinkedKnowledge(workspace, collection, record.id).map((item) => ({
        key: item.id,
        href: `/knowledge/${item.id}`,
        label: item.title,
        meta: getLabel(KNOWLEDGE_CATEGORIES, item.category),
      }))}
      groups={[{ options: linkableKnowledgeOptions(workspace, collection, record.id) }]}
      onAdd={(knowledgeId) => setLink(knowledgeId, collection, record.id, true)}
      onRemove={(knowledgeId) => setLink(knowledgeId, collection, record.id, false)}
    />
  )
}
