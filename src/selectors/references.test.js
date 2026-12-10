import { describe, expect, it } from 'vitest'
import { buildDeleteMessage, describeReferenceCounts } from './references.js'

describe('describeReferenceCounts', () => {
  it('describes counts in readable English', () => {
    expect(
      describeReferenceCounts([
        { collection: 'reviews', count: 2 },
        { collection: 'calendarEvents', count: 1 },
      ]),
    ).toBe('2 reviews and 1 calendar event')
    expect(describeReferenceCounts([{ collection: 'opportunities', count: 3 }])).toBe('3 opportunities')
    expect(describeReferenceCounts([])).toBe('')
  })
})

describe('V0.2 reference nouns', () => {
  it('names knowledge items linked to an internship or project', () => {
    expect(describeReferenceCounts([{ collection: 'knowledgeItems', count: 2 }])).toBe('2 knowledge items')
    expect(buildDeleteMessage('projects', [{ collection: 'knowledgeItems', count: 1 }])).toMatch(/^1 knowledge item is linked to this project/)
  })
})

describe('buildDeleteMessage', () => {
  it('explains that links are cleared and records kept (02 §A8)', () => {
    expect(
      buildDeleteMessage('opportunities', [
        { collection: 'reviews', count: 2 },
        { collection: 'calendarEvents', count: 1 },
      ]),
    ).toBe(
      '2 reviews and 1 calendar event are linked to this opportunity. The links will be removed; those records will be kept. This opportunity will be permanently deleted.',
    )
  })

  it('uses singular verb for one linked record', () => {
    expect(buildDeleteMessage('resumeVersions', [{ collection: 'opportunities', count: 1 }])).toMatch(
      /^1 opportunity is linked to this resume version\./,
    )
  })

  it('has a simple message when nothing is linked', () => {
    expect(buildDeleteMessage('opportunities', [])).toBe('This opportunity will be permanently deleted.')
  })
})
