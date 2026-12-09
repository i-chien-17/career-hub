/**
 * Navigation and page-title configuration (pure data + functions, no React).
 * Order follows 03_UI_Spec §2.1.
 */

export const MAIN_NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', path: '/' },
  { key: 'opportunities', label: 'Opportunities', path: '/opportunities' },
  { key: 'knowledge', label: 'Knowledge Library', path: '/knowledge' },
  { key: 'experience', label: 'Experience Hub', path: '/experience' },
  { key: 'calendar', label: 'Career Calendar', path: '/calendar' },
  { key: 'events', label: 'Enterprise Events', path: '/events' },
  { key: 'inbox', label: 'Career Inbox', path: '/inbox' },
]

/** Anchored near the bottom of the sidebar. */
export const SETTINGS_NAV_ITEM = { key: 'settings', label: 'Settings', path: '/settings' }

/** Not in the sidebar; reached from Settings and first-use tips (04 §3.6). */
export const HELP_PAGE = { key: 'help', label: 'Help & Guide', path: '/help' }

export const NOT_FOUND_TITLE = 'Page Not Found'

const DETAIL_TITLES = {
  opportunities: 'Opportunity Details',
  knowledge: 'Knowledge Details',
  events: 'Event Details',
}

/**
 * Returns the top-bar title for a pathname.
 * @param {string} pathname e.g. "/opportunities/abc"
 * @returns {string}
 */
export function getPageTitle(pathname) {
  const segments = String(pathname || '/')
    .split('/')
    .filter(Boolean)

  if (segments.length === 0) return 'Dashboard'

  const [section, id, ...rest] = segments
  const item = [...MAIN_NAV_ITEMS, SETTINGS_NAV_ITEM, HELP_PAGE].find((nav) => nav.path === `/${section}`)
  if (!item) return NOT_FOUND_TITLE

  if (id === undefined) return item.label
  if (rest.length === 0 && DETAIL_TITLES[section]) return DETAIL_TITLES[section]

  return NOT_FOUND_TITLE
}
