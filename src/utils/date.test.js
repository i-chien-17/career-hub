import { describe, expect, it } from 'vitest'
import {
  addDays,
  compareDateStrings,
  daysInMonth,
  getLocalToday,
  isValidDateString,
  isValidIsoTimestamp,
  isValidTimeString,
} from './date.js'

describe('getLocalToday', () => {
  it('uses local calendar components, not UTC', () => {
    // Local 00:30 on Jan 1 — in UTC+8 this is still Dec 31 in UTC.
    expect(getLocalToday(new Date(2027, 0, 1, 0, 30))).toBe('2027-01-01')
    expect(getLocalToday(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  })

  it('zero-pads month and day', () => {
    expect(getLocalToday(new Date(2026, 2, 5))).toBe('2026-03-05')
  })
})

describe('isValidDateString', () => {
  it.each(['2026-12-08', '2028-02-29', '2026-01-31'])('accepts %s', (value) => {
    expect(isValidDateString(value)).toBe(true)
  })

  it.each([
    '2026-02-29', // not a leap year
    '2026-02-30',
    '2026-13-01',
    '2026-00-10',
    '2026-04-31',
    '2026-12-8',
    '2026/12/08',
    '2026-12-08T00:00:00Z',
    '',
    null,
    20261208,
  ])('rejects %j', (value) => {
    expect(isValidDateString(value)).toBe(false)
  })
})

describe('isValidTimeString', () => {
  it.each(['00:00', '09:05', '23:59'])('accepts %s', (value) => {
    expect(isValidTimeString(value)).toBe(true)
  })

  it.each(['24:00', '9:05', '12:60', '12:5', '12:00:00', '', null])('rejects %j', (value) => {
    expect(isValidTimeString(value)).toBe(false)
  })
})

describe('isValidIsoTimestamp', () => {
  it('accepts toISOString output', () => {
    expect(isValidIsoTimestamp(new Date().toISOString())).toBe(true)
    expect(isValidIsoTimestamp('2026-12-07T12:00:00Z')).toBe(true)
  })

  it.each(['2026-12-07', '2026-12-07T12:00:00+08:00', '2026-12-07 12:00:00Z', '2026-13-07T12:00:00.000Z', null])(
    'rejects %j',
    (value) => {
      expect(isValidIsoTimestamp(value)).toBe(false)
    },
  )
})

describe('addDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
  })

  it('handles zero and large offsets', () => {
    expect(addDays('2026-12-08', 0)).toBe('2026-12-08')
    expect(addDays('2026-12-08', 14)).toBe('2026-12-22')
    expect(addDays('2026-12-08', 365)).toBe('2027-12-08')
  })

  it('is unaffected by DST transitions (March / November)', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09')
    expect(addDays('2026-10-31', 2)).toBe('2026-11-02')
  })

  it('throws on invalid input', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow()
  })
})

describe('compareDateStrings / daysInMonth', () => {
  it('orders dates and times', () => {
    expect(compareDateStrings('2026-12-08', '2026-12-09')).toBeLessThan(0)
    expect(compareDateStrings('2027-01-01', '2026-12-31')).toBeGreaterThan(0)
    expect(compareDateStrings('2026-12-08', '2026-12-08')).toBe(0)
    expect(compareDateStrings('09:30', '14:00')).toBeLessThan(0)
  })

  it('knows month lengths', () => {
    expect(daysInMonth(2026, 2)).toBe(28)
    expect(daysInMonth(2028, 2)).toBe(29)
    expect(daysInMonth(2026, 12)).toBe(31)
  })
})
