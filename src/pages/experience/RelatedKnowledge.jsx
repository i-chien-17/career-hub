import LinkedRecords from '../../components/workspace/LinkedRecords.jsx'
import { KNOWLEDGE_CATEGORIES, getLabel } from '../../data/schema.js'
import { useKnowledgeLink } from '../../hooks/useKnowledgeLink.js'
import { getLinkedKnowledge, linkableKnowledgeOptions } from '../../selectors/knowledgeLinks.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * "Related knowledge" block inside an internship or project view (V0.2 §3.2).
 * Links are stored on the knowledge items; this record is never modified.
 */
export default function RelatedKnowledge({ collection, record }) {
  const { workspace } = useWorkspace()
  const setLink = useKnowledgeLink()
  const noun = t(`records.noun.${collection}`)

  return (
    <LinkedRecords
      className="linked-records--modal"
      headingLevel={3}
      title={t('experience.relatedKnowledge.title')}
      addLabel={t('experience.relatedKnowledge.add')}
      selectLabel={t('experience.relatedKnowledge.select')}
      emptyText={t('experience.relatedKnowledge.empty', { noun })}
      noOptionsText={
        workspace.knowledgeItems.length === 0
          ? t('experience.relatedKnowledge.noneYet')
          : t('experience.relatedKnowledge.allLinked', { noun })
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
