import { describe, expect, it } from 'vitest'
import { daysBetween, describeDeadline, formatDate, formatShortDate, formatTimestamp, joinWithAnd, pluralize } from './format.js'

describe('formatDate', () => {
  it('formats calendar dates without timezone shifts', () => {
    expect(formatDate('2026-12-20')).toBe('Dec 20, 2026')
    expect(formatDate('2027-01-01')).toBe('Jan 1, 2027')
    expect(formatShortDate('2026-12-05')).toBe('Dec 5')
  })

  it('returns empty text for empty or invalid values', () => {
    expect(formatDate(null)).toBe('')
    expect(formatDate('2026-02-30')).toBe('')
    expect(formatTimestamp(null)).toBe('')
  })

  it('formats ISO timestamps as dates', () => {
    expect(formatTimestamp('2026-06-15T12:00:00.000Z')).toMatch(/^Jun 1[45], 2026$/)
  })
})

describe('daysBetween / describeDeadline', () => {
  const today = '2026-12-08'

  it('counts calendar days across months and years', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
    expect(daysBetween('2026-12-08', '2026-12-01')).toBe(-7)
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2) // DST week
  })

  it.each([
    ['2026-12-07', 'Overdue by 1 day', 'danger'],
    ['2026-12-01', 'Overdue by 7 days', 'danger'],
    ['2026-12-08', 'Due today', 'warning'],
    ['2026-12-09', 'Due tomorrow', 'warning'],
    ['2026-12-22', 'In 14 days', 'warning'],
    ['2026-12-23', 'In 15 days', 'neutral'],
  ])('%s → %s', (deadline, label, tone) => {
    expect(describeDeadline(deadline, today)).toEqual({ label, tone })
  })

  it('returns null without a deadline', () => {
    expect(describeDeadline(null, today)).toBeNull()
  })
})

describe('pluralize / joinWithAnd', () => {
  it('pluralizes', () => {
    expect(pluralize(1, 'review')).toBe('1 review')
    expect(pluralize(2, 'review')).toBe('2 reviews')
    expect(pluralize(2, 'opportunity', 'opportunities')).toBe('2 opportunities')
  })

  it('joins lists', () => {
    expect(joinWithAnd([])).toBe('')
    expect(joinWithAnd(['a'])).toBe('a')
    expect(joinWithAnd(['a', 'b'])).toBe('a and b')
    expect(joinWithAnd(['a', 'b', 'c'])).toBe('a, b, and c')
  })
})
