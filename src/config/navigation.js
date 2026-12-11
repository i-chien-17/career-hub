/**
 * Navigation and page-title configuration (pure data + functions, no React).
 * Order follows 03_UI_Spec §2.1, regrouped in V0.2 (04 §9.2 D18).
 * Labels are read from the i18n dictionary (nav.items.<key>, nav.groups.<key>)
 * in the active language each time they are accessed.
 */
import { t } from '../i18n/index.js'

const navItem = (key, path, group) => ({
  key,
  path,
  ...(group ? { group } : {}),
  get label() {
    return t(`nav.items.${key}`)
  },
})

const navGroup = (key) => ({
  key,
  get label() {
    return t(`nav.groups.${key}`)
  },
})

export const MAIN_NAV_ITEMS = [
  navItem('dashboard', '/'),
  navItem('opportunities', '/opportunities', 'jobSearch'),
  // V0.4 P5: next to Opportunities until the sidebar is regrouped in P8 (§6: Develop).
  navItem('interviewPrep', '/interview-prep', 'jobSearch'),
  navItem('events', '/events', 'jobSearch'),
  navItem('knowledge', '/knowledge', 'growth'),
  // V0.4 P3: placed next to the Knowledge Library until the sidebar is regrouped in P8 (§6).
  navItem('resources', '/resources', 'growth'),
  navItem('experience', '/experience', 'growth'),
  // V0.4 P4: next to Coffee Chat until the sidebar is regrouped in P8 (§6: Connect).
  navItem('contacts', '/contacts', 'growth'),
  navItem('coffeeChats', '/coffee-chats', 'growth'),
  navItem('inbox', '/inbox', 'planning'),
  navItem('roadmap', '/roadmap', 'planning'),
  navItem('calendar', '/calendar', 'planning'),
]

/** Sidebar sections (V0.2 D18). Items without a group (Dashboard) come first, unheaded. */
export const NAV_GROUPS = [navGroup('jobSearch'), navGroup('growth'), navGroup('planning')]

/** [{ group: null | { key, label }, items }] in display order. */
export function groupNavItems(items = MAIN_NAV_ITEMS) {
  return [
    { group: null, items: items.filter((item) => !item.group) },
    ...NAV_GROUPS.map((group) => ({ group, items: items.filter((item) => item.group === group.key) })),
  ].filter((section) => section.items.length > 0)
}

/** Anchored near the bottom of the sidebar. */
export const SETTINGS_NAV_ITEM = navItem('settings', '/settings')

/** Not in the sidebar; reached from Settings and first-use tips (04 §3.6). */
export const HELP_PAGE = navItem('help', '/help')

/** Title for unknown routes in the active language. */
export const notFoundTitle = () => t('pageTitles.notFound')

const DETAIL_TITLE_KEYS = {
  opportunities: 'pageTitles.opportunityDetails',
  knowledge: 'pageTitles.knowledgeDetails',
  resources: 'pageTitles.resourceDetails',
  contacts: 'pageTitles.contactDetails',
  'interview-prep': 'pageTitles.interviewPrepDetails',
  events: 'pageTitles.eventDetails',
  roadmap: 'pageTitles.goalDetails',
  'coffee-chats': 'pageTitles.coffeeChatDetails',
}

/** Sections inside a module: /knowledge/industries is a list, /knowledge/industries/:id its detail page (V0.4 F01). */
const SUBSECTION_DETAIL_TITLE_KEYS = {
  knowledge: {
    industries: 'taxonomy.industries.detailTitle',
    companies: 'taxonomy.companies.detailTitle',
    roles: 'taxonomy.roles.detailTitle',
  },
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

  if (segments.length === 0) return t('nav.items.dashboard')

  const [section, id, ...rest] = segments
  const item = [...MAIN_NAV_ITEMS, SETTINGS_NAV_ITEM, HELP_PAGE].find((nav) => nav.path === `/${section}`)
  if (!item) return notFoundTitle()

  if (id === undefined) return item.label

  const subsection = SUBSECTION_DETAIL_TITLE_KEYS[section]?.[id]
  if (subsection) {
    if (rest.length === 0) return item.label
    return rest.length === 1 ? t(subsection) : notFoundTitle()
  }

  if (rest.length === 0 && DETAIL_TITLE_KEYS[section]) return t(DETAIL_TITLE_KEYS[section])

  return notFoundTitle()
}
