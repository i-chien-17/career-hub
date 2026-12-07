import { describe, expect, it } from 'vitest'
import { addDays } from '../utils/date.js'
import { buildDemoWorkspace } from './demoData.js'
import { COLLECTIONS, TERMINAL_STATUSES } from './schema.js'
import { validateWorkspace } from './validators.js'

const NOW = new Date(2026, 11, 8, 10, 0) // local 2026-12-08 10:00
const TODAY = '2026-12-08'

describe('buildDemoWorkspace', () => {
  const demo = buildDemoWorkspace({ now: NOW, today: TODAY })

  it('produces a workspace that passes full validation (incl. references)', () => {
    const result = validateWorkspace(demo)
    expect(result.errors).toEqual([])
    expect(result.ok).toBe(true)
  })

  it('has records in every collection', () => {
    for (const collection of COLLECTIONS) expect(demo[collection].length, collection).toBeGreaterThan(0)
  })

  it('resolves dates relative to the given day', () => {
    const lumen = demo.opportunities.find((o) => o.company === 'Lumen Data Co.')
    expect(lumen.deadline).toBe(addDays(TODAY, 5))
    const later = buildDemoWorkspace({ now: NOW, today: '2027-03-01' })
    expect(later.opportunities.find((o) => o.company === 'Lumen Data Co.').deadline).toBe('2027-03-06')
  })

  it('uses the local date of `now` when no `today` is given', () => {
    const lumen = buildDemoWorkspace({ now: NOW }).opportunities.find((o) => o.company === 'Lumen Data Co.')
    expect(lumen.deadline).toBe('2026-12-13')
  })

  it('keeps updatedAt >= createdAt and timestamps not after now', () => {
    for (const collection of COLLECTIONS) {
      for (const record of demo[collection]) {
        expect(record.updatedAt >= record.createdAt, `${collection} ${record.id}`).toBe(true)
        expect(Date.parse(record.updatedAt)).toBeLessThanOrEqual(NOW.getTime())
      }
    }
  })

  it('generates unique ids across the dataset', () => {
    const ids = COLLECTIONS.flatMap((c) => demo[c].map((r) => r.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('contains the scenarios later phases need', () => {
    const opps = demo.opportunities
    // manual deadline event duplicating an opportunity deadline (dedup case)
    expect(
      demo.calendarEvents.some((event) => {
        const opp = opps.find((o) => o.id === event.relatedOpportunityId)
        return event.type === 'deadline' && opp && opp.deadline === event.startDate
      }),
    ).toBe(true)
    // overdue but still open
    expect(opps.some((o) => o.deadline && o.deadline < TODAY && !TERMINAL_STATUSES.includes(o.status))).toBe(true)
    // terminal statuses, multi-day, cancelled, timed events, both review types
    expect(opps.some((o) => TERMINAL_STATUSES.includes(o.status))).toBe(true)
    expect(demo.calendarEvents.some((e) => e.endDate && e.endDate > e.startDate)).toBe(true)
    expect(demo.calendarEvents.some((e) => e.status === 'cancelled')).toBe(true)
    expect(demo.calendarEvents.some((e) => !e.allDay && e.startTime)).toBe(true)
    expect(new Set(demo.reviews.map((r) => r.type))).toEqual(new Set(['interview', 'work']))
  })

  it('uses only fictional example.com URLs', () => {
    const urls = JSON.stringify(demo).match(/https?:\/\/[^"]+/g) ?? []
    expect(urls.length).toBeGreaterThan(0)
    for (const url of urls) expect(new URL(url).hostname).toBe('example.com')
  })
})
