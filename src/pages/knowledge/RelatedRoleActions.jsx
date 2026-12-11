import { Link2, Plus } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import { relatedRoleActions } from '../../selectors/taxonomy.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import TaxonomyFormModal from './TaxonomyFormModal.jsx'
import { t } from '../../i18n/index.js'

/**
 * Related-role text on an article → Role records (V0.4 FR-KT-14, Q3).
 * Nothing is converted automatically: for each name the user can create a Role
 * (form prefilled with the name, confirmed by Save) or link an existing Role
 * with the same name. The text itself is kept either way.
 */
export default function RelatedRoleActions({ item }) {
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const [creatingName, setCreatingName] = useState(null)
  // Names already linked as a Role need no action.
  const actions = relatedRoleActions(workspace, item).filter(({ status }) => status !== 'linked')
  if (!actions.length && creatingName === null) return null

  const linkRole = (roleId) => {
    const current = workspace.knowledgeItems.find((k) => k.id === item.id)
    if (!current) {
      showToast({ type: 'error', message: t('knowledge.gone') })
      return
    }
    const result = updateRecord('knowledgeItems', item.id, { roleIds: [...current.roleIds.filter((id) => id !== roleId), roleId] })
    if (!result.ok) {
      showToast({ type: 'error', message: result.message ?? result.errors?.[0]?.message ?? t('knowledgeLink.fallback') })
      return
    }
    showToast({ message: t('knowledgeLink.added') })
  }

  return (
    <>
      {actions.length > 0 && (
      <div className="role-actions">
      <p className="form-hint">{t('taxonomy.article.roleActionsHint')}</p>
      <ul aria-label={t('taxonomy.article.roleActionsLabel')}>
        {actions.map(({ name, status, role }) => (
          <li key={name}>
            <span>{name}</span>
            {status === 'link' && (
              <Button size="sm" icon={Link2} onClick={() => linkRole(role.id)} aria-label={t('taxonomy.article.linkRoleNamed', { name })}>
                {t('taxonomy.article.linkRole')}
              </Button>
            )}
            {status === 'create' && (
              <Button size="sm" icon={Plus} onClick={() => setCreatingName(name)} aria-label={t('taxonomy.article.createRoleNamed', { name })}>
                {t('taxonomy.article.createRole')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      </div>
      )}

      {creatingName !== null && (
        <TaxonomyFormModal
          collection="roles"
          record={null}
          defaults={{ name: creatingName }}
          note={t('taxonomy.article.createRoleNote')}
          onClose={() => setCreatingName(null)}
          onSaved={(role) => linkRole(role.id)}
        />
      )}
    </>
  )
}
