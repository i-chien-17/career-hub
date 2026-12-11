import { afterEach, describe, expect, it } from 'vitest'
import { setActiveLocale } from '../i18n/index.js'
import { MAIN_NAV_ITEMS, NAV_GROUPS, SETTINGS_NAV_ITEM, getPageTitle, groupNavItems, notFoundTitle } from './navigation.js'

describe('navigation config', () => {
  it('lists main navigation in the order defined by V0.4 §6', () => {
    expect(MAIN_NAV_ITEMS.map((item) => item.label)).toEqual([
      'Dashboard',
      'Opportunities',
      'Enterprise Events',
      'Knowledge Library',
      'Resource Directory',
      'Contacts',
      'Coffee Chat',
      'Experience Hub',
      'Career Roadmap',
      'Interview Prep',
      'Career Inbox',
      'Career Calendar',
    ])
    expect(SETTINGS_NAV_ITEM.path).toBe('/settings')
  })

  it('groups the sidebar: Dashboard first, then Discover, Connect, Develop, Organize (11 items)', () => {
    expect(groupNavItems().map(({ group, items }) => [group?.label ?? null, items.map((item) => item.label)])).toEqual([
      [null, ['Dashboard']],
      ['Discover', ['Opportunities', 'Enterprise Events', 'Knowledge Library', 'Resource Directory']],
      ['Connect', ['Contacts', 'Coffee Chat']],
      ['Develop', ['Experience Hub', 'Career Roadmap', 'Interview Prep']],
      ['Organize', ['Career Inbox', 'Career Calendar']],
    ])
    expect(MAIN_NAV_ITEMS.filter((item) => item.group)).toHaveLength(11)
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
    ['/knowledge/industries', 'Knowledge Library'],
    ['/knowledge/roles/', 'Knowledge Library'],
    ['/resources', 'Resource Directory'],
    ['/contacts', 'Contacts'],
    ['/interview-prep', 'Interview Prep'],
    ['/experience', 'Experience Hub'],
    ['/coffee-chats', 'Coffee Chat'],
    ['/calendar', 'Career Calendar'],
    ['/events', 'Enterprise Events'],
    ['/inbox', 'Career Inbox'],
    ['/roadmap', 'Career Roadmap'],
    ['/settings', 'Settings'],
    ['/help', 'Help & Guide'],
  ])('returns the section title for %j', (pathname, title) => {
    expect(getPageTitle(pathname)).toBe(title)
  })

  it('returns detail titles for supported detail routes', () => {
    expect(getPageTitle('/opportunities/123')).toBe('Opportunity Details')
    expect(getPageTitle('/knowledge/abc')).toBe('Knowledge Details')
    expect(getPageTitle('/knowledge/industries/i1')).toBe('Industry Details')
    expect(getPageTitle('/knowledge/companies/c1')).toBe('Company Details')
    expect(getPageTitle('/knowledge/roles/r1')).toBe('Role Details')
    expect(getPageTitle('/resources/r1')).toBe('Resource Details')
    expect(getPageTitle('/contacts/c1')).toBe('Contact Details')
    expect(getPageTitle('/interview-prep/p1')).toBe('Interview Prep Details')
    expect(getPageTitle('/events/e1')).toBe('Event Details')
    expect(getPageTitle('/roadmap/g1')).toBe('Goal Details')
    expect(getPageTitle('/coffee-chats/c1')).toBe('Coffee Chat Details')
  })

  it('returns the not-found title for unknown or unsupported paths', () => {
    expect(getPageTitle('/unknown')).toBe(notFoundTitle())
    expect(getPageTitle('/calendar/2026')).toBe(notFoundTitle())
    expect(getPageTitle('/inbox/123')).toBe(notFoundTitle())
    expect(getPageTitle('/help/evaluation')).toBe(notFoundTitle())
    expect(getPageTitle('/opportunities/1/extra')).toBe(notFoundTitle())
    expect(getPageTitle('/knowledge/abc/extra')).toBe(notFoundTitle())
    expect(getPageTitle('/knowledge/roles/r1/extra')).toBe(notFoundTitle())
    expect(getPageTitle('/resources/r1/extra')).toBe(notFoundTitle())
  })
})

describe('navigation in Traditional Chinese', () => {
  afterEach(() => setActiveLocale('en'))

  it('reads labels and titles from the active language', () => {
    setActiveLocale('zh-TW')
    expect(groupNavItems().map(({ group, items }) => [group?.label ?? null, items.map((item) => item.label)])).toEqual([
      [null, ['總覽']],
      ['探索', ['職涯機會', '企業活動', '知識庫', '資源目錄']],
      ['人脈', ['聯絡人', 'Coffee Chat']],
      ['發展', ['經歷中心', '職涯藍圖', '面試準備']],
      ['整理', ['職涯收集箱', '職涯行事曆']],
    ])
    expect(SETTINGS_NAV_ITEM.label).toBe('設定')
    expect(getPageTitle('/help')).toBe('使用說明')
    expect(getPageTitle('/opportunities/x')).toBe('職涯機會詳情')
    expect(getPageTitle('/roadmap/x')).toBe('目標詳情')
    expect(getPageTitle('/coffee-chats/x')).toBe('Coffee Chat詳情')
    expect(getPageTitle('/resources/x')).toBe('資源詳情')
    expect(getPageTitle('/contacts/x')).toBe('聯絡人詳情')
    expect(getPageTitle('/interview-prep/x')).toBe('面試準備詳情')
    expect(getPageTitle('/knowledge/companies/x')).toBe('公司詳情')
    expect(getPageTitle('/nope')).toBe('找不到頁面')
    // Keys and paths do not depend on the language.
    expect(MAIN_NAV_ITEMS.map((item) => item.path)).toEqual(['/', '/opportunities', '/events', '/knowledge', '/resources', '/contacts', '/coffee-chats', '/experience', '/roadmap', '/interview-prep', '/inbox', '/calendar'])
  })
})
