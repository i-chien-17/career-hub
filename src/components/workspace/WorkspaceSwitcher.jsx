import { FlaskConical, User } from 'lucide-react'
import { useState } from 'react'
import { useWorkspace } from '../../state/useWorkspace.js'
import Button from '../ui/Button.jsx'
import Modal from '../ui/Modal.jsx'
import { t } from '../../i18n/index.js'

const WORKSPACES = [
  { key: 'personal', Icon: User },
  { key: 'demo', Icon: FlaskConical },
]

/**
 * Personal / Demo switcher in the top bar (02 §A1, 03 §2.2).
 * Selecting Personal before it exists offers to create it.
 */
export default function WorkspaceSwitcher() {
  const { active, switchWorkspace, createPersonal } = useWorkspace()
  const [createOpen, setCreateOpen] = useState(false)

  const handleSelect = (kind) => {
    const result = switchWorkspace(kind)
    if (result.needsPersonal) setCreateOpen(true)
  }

  return (
    <>
      <div className="workspace-switcher" role="group" aria-label={t('workspace.groupLabel')}>
        {WORKSPACES.map(({ key, Icon }) => (
          <button
            key={key}
            type="button"
            className="workspace-option"
            aria-pressed={active === key}
            onClick={() => handleSelect(key)}
          >
            <Icon size={15} aria-hidden="true" />
            <span className="workspace-option-label">{t(`workspace.${key}`)}</span>
          </button>
        ))}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t('workspace.createTitle')}
        size="sm"
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)}>{t('common.cancel')}</Button>
            <Button
              variant="primary"
              onClick={() => {
                setCreateOpen(false)
                createPersonal()
              }}
            >
              {t('workspace.createTitle')}
            </Button>
          </>
        }
      >
        <p>{t('workspace.createBody')}</p>
      </Modal>
    </>
  )
}
