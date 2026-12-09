import { describe, expect, it } from 'vitest'
import { MAIN_NAV_ITEMS, NAV_GROUPS, NOT_FOUND_TITLE, SETTINGS_NAV_ITEM, getPageTitle, groupNavItems } from './navigation.js'

describe('navigation config', () => {
  it('lists main navigation in the order defined by D18', () => {
    expect(MAIN_NAV_ITEMS.map((item) => item.label)).toEqual([
      'Dashboard',
      'Opportunities',
      'Enterprise Events',
      'Knowledge Library',
      'Experience Hub',
      'Career Inbox',
      'Career Calendar',
    ])
    expect(SETTINGS_NAV_ITEM.path).toBe('/settings')
  })

  it('groups the sidebar: Dashboard first, then Job Search, Growth, Planning', () => {
    expect(groupNavItems().map(({ group, items }) => [group?.label ?? null, items.map((item) => item.label)])).toEqual([
      [null, ['Dashboard']],
      ['Job Search', ['Opportunities', 'Enterprise Events']],
      ['Growth', ['Knowledge Library', 'Experience Hub']],
      ['Planning', ['Career Inbox', 'Career Calendar']],
    ])
  })

  it('puts every item in a known group or none', () => {
    const keys = new Set(NAV_GROUPS.map((group) => group.key))
    expect(MAIN_NAV_ITEMS.every((item) => !item.group || keys.has(item.group))).toBe(true)
    expect(groupNavItems([{ key: 'x', label: 'X', path: '/x' }])).toEqual([{ group: null, items: [{ key: 'x', label: 'X', path: '/x' }] }])
  })
})

describe('getPageTitle', () => {
  it.each([
    ['/', 'Dashboard'],
    ['', 'Dashboard'],
    ['/opportunities', 'Opportunities'],
    ['/opportunities/', 'Opportunities'],
    ['/knowledge', 'Knowledge Library'],
    ['/experience', 'Experience Hub'],
    ['/calendar', 'Career Calendar'],
    ['/events', 'Enterprise Events'],
    ['/inbox', 'Career Inbox'],
    ['/settings', 'Settings'],
    ['/help', 'Help & Guide'],
  ])('returns the section title for %j', (pathname, title) => {
    expect(getPageTitle(pathname)).toBe(title)
  })

  it('returns detail titles for supported detail routes', () => {
    expect(getPageTitle('/opportunities/123')).toBe('Opportunity Details')
    expect(getPageTitle('/knowledge/abc')).toBe('Knowledge Details')
    expect(getPageTitle('/events/e1')).toBe('Event Details')
  })

  it('returns the not-found title for unknown or unsupported paths', () => {
    expect(getPageTitle('/unknown')).toBe(NOT_FOUND_TITLE)
    expect(getPageTitle('/calendar/2026')).toBe(NOT_FOUND_TITLE)
    expect(getPageTitle('/inbox/123')).toBe(NOT_FOUND_TITLE)
    expect(getPageTitle('/help/evaluation')).toBe(NOT_FOUND_TITLE)
    expect(getPageTitle('/opportunities/1/extra')).toBe(NOT_FOUND_TITLE)
  })
})
