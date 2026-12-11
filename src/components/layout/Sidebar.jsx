import {
  BookOpen,
  Building2,
  Briefcase,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardCheck,
  Coffee,
  Inbox,
  Layers,
  LayoutDashboard,
  Library,
  Milestone,
  Settings,
  UsersRound,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { SETTINGS_NAV_ITEM, groupNavItems } from '../../config/navigation.js'
import { useI18n } from '../../i18n/useI18n.js'

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  opportunities: Briefcase,
  interviewPrep: ClipboardCheck,
  knowledge: BookOpen,
  resources: Library,
  experience: Layers,
  contacts: UsersRound,
  coffeeChats: Coffee,
  calendar: CalendarDays,
  events: Building2,
  inbox: Inbox,
  roadmap: Milestone,
  settings: Settings,
}

function SidebarLink({ item, onNavigate }) {
  const Icon = NAV_ICONS[item.key]
  return (
    <li>
      <NavLink
        to={item.path}
        end={item.path === '/'}
        className="sidebar-link"
        onClick={onNavigate}
      >
        <Icon size={18} aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>
    </li>
  )
}

/**
 * Main navigation. Fixed on desktop; slide-out drawer on mobile (≤ 900px).
 * 03_UI_Spec §2.1, §1.3.
 */
export default function Sidebar({ id, isOpen, onClose, onDismiss, closeButtonRef }) {
  const { t } = useI18n()
  return (
    <aside id={id} className={`sidebar${isOpen ? ' is-open' : ''}`} aria-label={t('nav.mainNavigation')}>
      <div className="sidebar-header">
        <NavLink to="/" className="sidebar-brand" onClick={onClose}>
          <BriefcaseBusiness size={22} className="sidebar-brand-icon" aria-hidden="true" />
          <span>Career Hub</span>
        </NavLink>
        <button
          ref={closeButtonRef}
          type="button"
          className="icon-button sidebar-close"
          onClick={onDismiss}
          aria-label={t('nav.closeNavigation')}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <nav className="sidebar-nav">
        {groupNavItems().map(({ group, items }) => (
          <div key={group?.key ?? 'main'} className="sidebar-group">
            {group && (
              <p id={`nav-group-${group.key}`} className="sidebar-group-label">
                {group.label}
              </p>
            )}
            <ul className="sidebar-list" aria-labelledby={group ? `nav-group-${group.key}` : undefined}>
              {items.map((item) => (
                <SidebarLink key={item.key} item={item} onNavigate={onClose} />
              ))}
            </ul>
          </div>
        ))}
        <ul className="sidebar-list sidebar-list--bottom">
          <SidebarLink item={SETTINGS_NAV_ITEM} onNavigate={onClose} />
        </ul>
      </nav>
    </aside>
  )
}
