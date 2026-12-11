import { useNavigate } from 'react-router-dom'
import Tabs from '../../components/ui/Tabs.jsx'
import { TAXONOMY_COLLECTIONS, taxonomyListHref } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

export const KNOWLEDGE_VIEWS_ID = 'knowledge-views'

/**
 * Knowledge Library sections (V0.4 FR-KT-12): Articles / Industries /
 * Companies / Roles. Each section is its own route; the page wraps its
 * content in <div role="tabpanel" id="knowledge-views-panel"
 * aria-labelledby={`knowledge-views-tab-${active}`}>.
 * active: 'articles' | 'industries' | 'companies' | 'roles'
 */
export default function KnowledgeViewTabs({ active }) {
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const tabs = [
    { key: 'articles', label: t('taxonomy.views.articles'), count: workspace.knowledgeItems.length },
    ...TAXONOMY_COLLECTIONS.map((collection) => ({
      key: collection,
      label: t(`taxonomy.views.${collection}`),
      count: workspace[collection].length,
    })),
  ]
  return (
    <Tabs
      tabs={tabs}
      activeKey={active}
      idPrefix={KNOWLEDGE_VIEWS_ID}
      label={t('taxonomy.views.label')}
      onChange={(key) => navigate(key === 'articles' ? '/knowledge' : taxonomyListHref(key))}
    />
  )
}
