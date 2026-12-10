import { Menu } from 'lucide-react'
import { useI18n } from '../../i18n/useI18n.js'
import LanguagePicker from '../i18n/LanguagePicker.jsx'
import WorkspaceSwitcher from '../workspace/WorkspaceSwitcher.jsx'

/**
 * Page title + language picker + workspace switcher (+ mobile menu button).
 * No avatar, notification bell, or account menu in V0.1 (03_UI_Spec §2.2).
 */
export default function TopBar({ title, isNavOpen, onMenuClick, menuButtonRef, navId }) {
  const { t } = useI18n()
  return (
    <header className="topbar">
      <button
        ref={menuButtonRef}
        type="button"
        className="icon-button topbar-menu-button"
        onClick={onMenuClick}
        aria-label={t('nav.openNavigation')}
        aria-expanded={isNavOpen}
        aria-controls={navId}
      >
        <Menu size={22} aria-hidden="true" />
      </button>
      <p className="topbar-title">{title}</p>
      <LanguagePicker />
      <WorkspaceSwitcher />
    </header>
  )
}
