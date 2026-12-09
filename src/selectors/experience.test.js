import { describe, expect, it } from 'vitest'
import { formatPeriod, getResumeUsage, mergeUnique, sortByPeriod, sortProfileItems } from './experience.js'

describe('formatPeriod', () => {
  it('formats full, open-ended, end-only, single-day, and empty periods', () => {
    expect(formatPeriod('2026-06-01', '2026-08-31')).toBe('Jun 1, 2026 – Aug 31, 2026')
    expect(formatPeriod('2026-06-01', null)).toBe('Jun 1, 2026 – Present')
    expect(formatPeriod('2026-06-01', null, { openEndLabel: 'ongoing' })).toBe('Jun 1, 2026 – ongoing')
    expect(formatPeriod('2026-06-01', null, { openEndLabel: null })).toBe('From Jun 1, 2026')
    expect(formatPeriod(null, '2026-08-31')).toBe('Until Aug 31, 2026')
    expect(formatPeriod('2026-06-01', '2026-06-01')).toBe('Jun 1, 2026')
    expect(formatPeriod(null, null)).toBe('')
  })
})

describe('sortByPeriod', () => {
  const r = (id, startDate, endDate, updatedAt = '2026-12-01T00:00:00.000Z') => ({ id, startDate, endDate, updatedAt })

  it('puts ongoing first, then most recent end/start date, undated last', () => {
    const list = [
      r('old', '2025-01-01', '2025-03-01'),
      r('undated', null, null),
      r('recent', '2026-06-01', '2026-08-31'),
      r('ongoing', '2026-10-01', null),
      r('endOnly', null, '2026-05-01'),
    ]
    expect(sortByPeriod(list).map((x) => x.id)).toEqual(['ongoing', 'recent', 'endOnly', 'old', 'undated'])
    expect(list[0].id).toBe('old') // not mutated
  })

  it('breaks ties by start date, then by updatedAt', () => {
    const list = [
      r('a', '2026-01-01', '2026-06-30'),
      r('b', '2026-03-01', '2026-06-30'),
      r('c', null, null, '2026-12-01T00:00:00.000Z'),
      r('d', null, null, '2026-12-05T00:00:00.000Z'),
    ]
    expect(sortByPeriod(list).map((x) => x.id)).toEqual(['b', 'a', 'd', 'c'])
  })
})

describe('sortProfileItems', () => {
  it('groups by type order, then title', () => {
    const items = [
      { id: '1', type: 'other', title: 'Zeta' },
      { id: '2', type: 'certificate', title: 'b cert' },
      { id: '3', type: 'portfolio', title: 'Site' },
      { id: '4', type: 'certificate', title: 'A cert' },
    ]
    expect(sortProfileItems(items).map((i) => i.id)).toEqual(['3', '4', '2', '1'])
  })
})

describe('mergeUnique', () => {
  it('merges lists without case-insensitive duplicates, keeping commas inside items', () => {
    expect(mergeUnique(['Excel', 'SQL'], ['sql', 'Data cleaning, basic'])).toEqual(['Excel', 'SQL', 'Data cleaning, basic'])
    expect(mergeUnique([], [])).toEqual([])
  })
})

describe('getResumeUsage (V0.2 P6-2)', () => {
  it('lists opportunities using a version, most recently updated first', () => {
    const o = (id, resumeVersionId, updatedAt) => ({ id, resumeVersionId, updatedAt })
    const list = [o('a', 'r1', '2026-12-01T00:00:00.000Z'), o('b', 'r2', '2026-12-05T00:00:00.000Z'), o('c', 'r1', '2026-12-03T00:00:00.000Z'), o('d', null, '2026-12-09T00:00:00.000Z')]
    expect(getResumeUsage(list, 'r1').map((x) => x.id)).toEqual(['c', 'a'])
    expect(getResumeUsage(list, 'zz')).toEqual([])
  })
})
