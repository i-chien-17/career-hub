import { Menu } from 'lucide-react'
import WorkspaceSwitcher from '../workspace/WorkspaceSwitcher.jsx'

/**
 * Page title + workspace switcher (+ mobile menu button).
 * No avatar, notification bell, or account menu in V0.1 (03_UI_Spec §2.2).
 */
export default function TopBar({ title, isNavOpen, onMenuClick, menuButtonRef, navId }) {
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
      <WorkspaceSwitcher />
    </header>
  )
}
