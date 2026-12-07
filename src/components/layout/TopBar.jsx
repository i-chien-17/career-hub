import { FlaskConical, Menu, User } from 'lucide-react'

const WORKSPACES = [
  { key: 'personal', label: 'Personal', Icon: User },
  { key: 'demo', label: 'Demo', Icon: FlaskConical },
]

/**
 * Workspace switcher — UI only in P1.
 * P3 connects it to the workspace context and storage (02 §A1).
 */
function WorkspaceSwitcher({ value, onChange }) {
  return (
    <div className="workspace-switcher" role="group" aria-label="Workspace">
      {WORKSPACES.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          className="workspace-option"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          <Icon size={15} aria-hidden="true" />
          <span className="workspace-option-label">{label}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * Page title + workspace switcher (+ mobile menu button).
 * No avatar, notification bell, or account menu in V0.1 (03_UI_Spec §2.2).
 */
export default function TopBar({
  title,
  workspace,
  onWorkspaceChange,
  isNavOpen,
  onMenuClick,
  menuButtonRef,
  navId,
}) {
  return (
    <header className="topbar">
      <button
        ref={menuButtonRef}
        type="button"
        className="icon-button topbar-menu-button"
        onClick={onMenuClick}
        aria-label="Open navigation"
        aria-expanded={isNavOpen}
        aria-controls={navId}
      >
        <Menu size={22} aria-hidden="true" />
      </button>
      <p className="topbar-title">{title}</p>
      <WorkspaceSwitcher value={workspace} onChange={onWorkspaceChange} />
    </header>
  )
}
