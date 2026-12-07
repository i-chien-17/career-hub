import { FlaskConical, User } from 'lucide-react'
import { useState } from 'react'
import { useWorkspace } from '../../state/useWorkspace.js'
import Button from '../ui/Button.jsx'
import Modal from '../ui/Modal.jsx'

const WORKSPACES = [
  { key: 'personal', label: 'Personal', Icon: User },
  { key: 'demo', label: 'Demo', Icon: FlaskConical },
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
      <div className="workspace-switcher" role="group" aria-label="Workspace">
        {WORKSPACES.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className="workspace-option"
            aria-pressed={active === key}
            onClick={() => handleSelect(key)}
          >
            <Icon size={15} aria-hidden="true" />
            <span className="workspace-option-label">{label}</span>
          </button>
        ))}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Personal Workspace"
        size="sm"
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setCreateOpen(false)
                createPersonal()
              }}
            >
              Create Personal Workspace
            </Button>
          </>
        }
      >
        <p>
          You don&apos;t have a Personal workspace in this browser yet. Create an empty one to start adding your own
          records. Demo data is not copied into it.
        </p>
      </Modal>
    </>
  )
}
