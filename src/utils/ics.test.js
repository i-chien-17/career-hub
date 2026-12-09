import { describe, expect, it } from 'vitest'
import { escapeText, foldLine, icsTimestamp, serializeCalendar, timeProperties } from './ics.js'

const octets = (text) => new TextEncoder().encode(text).length

describe('escapeText', () => {
  it('escapes backslash, semicolon, comma, and newlines', () => {
    expect(escapeText('a\\b;c,d\ne\r\nf')).toBe(String.raw`a\\b\;c\,d\ne\nf`)
    expect(escapeText(null)).toBe('')
  })
})

describe('foldLine', () => {
  it('keeps short lines and folds long ones at 75 octets without splitting characters', () => {
    expect(foldLine('SUMMARY:short')).toBe('SUMMARY:short')
    const long = `DESCRIPTION:${'職涯活動'.repeat(30)}`
    const physical = foldLine(long).split('\r\n')
    expect(physical.length).toBeGreaterThan(1)
    for (const line of physical) expect(octets(line)).toBeLessThanOrEqual(75)
    expect(physical.slice(1).every((line) => line.startsWith(' '))).toBe(true)
    expect(physical.map((line, i) => (i ? line.slice(1) : line)).join('')).toBe(long)
  })
})

describe('timeProperties', () => {
  it('writes all-day items as dates with an exclusive end', () => {
    expect(timeProperties({ startDate: '2026-12-31', endDate: null, allDay: true })).toEqual([
      'DTSTART;VALUE=DATE:20261231',
      'DTEND;VALUE=DATE:20270101',
    ])
    expect(timeProperties({ startDate: '2026-06-28', endDate: '2026-07-02', allDay: true })[1]).toBe('DTEND;VALUE=DATE:20260703')
  })

  it('writes timed items as floating local times (no timezone shift)', () => {
    expect(timeProperties({ startDate: '2026-12-10', endDate: '2026-12-10', allDay: false, startTime: '23:30', endTime: '23:45' })).toEqual([
      'DTSTART:20261210T233000',
      'DTEND:20261210T234500',
    ])
    expect(timeProperties({ startDate: '2026-12-10', endDate: '2026-12-10', allDay: false, startTime: '09:00', endTime: null })).toEqual([
      'DTSTART:20261210T090000',
    ])
    expect(timeProperties({ startDate: '2026-12-10', endDate: '2026-12-12', allDay: false, startTime: '09:00', endTime: null })).toEqual([
      'DTSTART:20261210T090000',
      'DTEND:20261213T000000',
    ])
  })
})

describe('serializeCalendar', () => {
  it('produces a valid VCALENDAR with CRLF line endings', () => {
    const now = new Date('2026-12-09T08:05:03.123Z')
    expect(icsTimestamp(now)).toBe('20261209T080503Z')
    const text = serializeCalendar(
      [
        {
          uid: 'event-1@career-hub.local',
          summary: 'Fair, day 1',
          startDate: '2026-12-10',
          endDate: '2026-12-10',
          allDay: true,
          description: 'Line 1\nLine 2',
          location: 'Hall; B',
          url: 'https://example.com/a',
          categories: ['Career Hub', 'Enterprise event'],
          cancelled: true,
          transparent: true,
        },
      ],
      { now },
    )
    expect(text.endsWith('\r\n')).toBe(true)
    expect(text.replace(/\r\n/g, '').includes('\n')).toBe(false)
    const lines = text.split('\r\n')
    expect(lines.slice(0, 3)).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Career Hub//Career Hub Calendar Export//EN'])
    expect(lines).toContain('BEGIN:VEVENT')
    expect(lines).toContain('DTSTAMP:20261209T080503Z')
    expect(lines).toContain('SUMMARY:Fair\\, day 1')
    expect(lines).toContain('DESCRIPTION:Line 1\\nLine 2')
    expect(lines).toContain(String.raw`LOCATION:Hall\; B`)
    expect(lines).toContain('CATEGORIES:Career Hub,Enterprise event')
    expect(lines).toContain('STATUS:CANCELLED')
    expect(lines).toContain('TRANSP:TRANSPARENT')
    expect(lines.at(-2)).toBe('END:VCALENDAR')
  })
})
