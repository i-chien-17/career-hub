import { describe, expect, it } from 'vitest'
import {
  DEFAULT_QUERY,
  countByGroup,
  filterOpportunities,
  hasActiveFilters,
  parseOpportunityQuery,
  sortOpportunities,
  toOpportunitySearchParams,
} from './opportunities.js'

const TODAY = '2026-12-08'
const opp = (id, overrides) => ({
  id,
  company: `Company ${id}`,
  position: 'Analyst',
  category: 'internship',
  status: 'saved',
  deadline: null,
  notes: null,
  createdAt: `2026-12-0${id}T00:00:00.000Z`,
  updatedAt: `2026-12-0${id}T00:00:00.000Z`,
  ...overrides,
})

const LIST = [
  opp('1', { company: 'Lumen Data', status: 'preparing', deadline: '2026-12-13', notes: 'Ask about SQL test' }),
  opp('2', { company: 'Harborview', status: 'interviewing', deadline: '2026-11-28', category: 'full_time' }),
  opp('3', { company: 'Asterfield Bank', status: 'applied', deadline: '2026-12-08' }),
  opp('4', { company: 'Northbeam', status: 'saved', deadline: '2026-12-05' }),
  opp('5', { company: 'Kestrel', status: 'rejected', deadline: '2026-11-01' }),
  opp('6', { company: 'Pinecrest', status: 'planned', deadline: null }),
]
const ids = (list) => list.map((o) => o.id)
const run = (query) => ids(filterOpportunities(LIST, { ...DEFAULT_QUERY, ...query }, TODAY))

describe('parseOpportunityQuery / toOpportunitySearchParams', () => {
  it('reads valid params and ignores unknown values', () => {
    const query = parseOpportunityQuery(new URLSearchParams('q=sql&status=applied&group=active&sort=deadline&category=nope&deadline=soon'))
    expect(query).toEqual({ ...DEFAULT_QUERY, q: 'sql', status: 'applied', group: 'active', sort: 'deadline' })
  })

  it('omits defaults when writing params', () => {
    expect(toOpportunitySearchParams({ ...DEFAULT_QUERY, group: 'open', deadline: 'expired' }).toString()).toBe('group=open&deadline=expired')
    expect(toOpportunitySearchParams(DEFAULT_QUERY).toString()).toBe('')
  })

  it('detects active filters (sort alone is not a filter)', () => {
    expect(hasActiveFilters({ ...DEFAULT_QUERY, sort: 'deadline' })).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_QUERY, q: '  ' })).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_QUERY, group: 'saved' })).toBe(true)
  })
})

describe('filterOpportunities', () => {
  it('returns everything with the default query', () => {
    expect(run({})).toEqual(['1', '2', '3', '4', '5', '6'])
  })

  it('searches company, position, and notes case-insensitively, all terms required', () => {
    expect(run({ q: 'lumen' })).toEqual(['1'])
    expect(run({ q: 'SQL test' })).toEqual(['1'])
    expect(run({ q: 'analyst lumen' })).toEqual(['1'])
    expect(run({ q: 'analyst zzz' })).toEqual([])
  })

  it('filters by category and status', () => {
    expect(run({ category: 'full_time' })).toEqual(['2'])
    expect(run({ status: 'applied' })).toEqual(['3'])
  })

  it('applies quick-tab and dashboard status groups', () => {
    expect(run({ group: 'saved' })).toEqual(['4', '6'])
    expect(run({ group: 'in_progress' })).toEqual(['1', '3'])
    expect(run({ group: 'interviewing' })).toEqual(['2'])
    expect(run({ group: 'completed' })).toEqual(['5'])
    expect(run({ group: 'active' })).toEqual(['1', '2', '3'])
    expect(run({ group: 'open' })).toEqual(['1', '2', '3', '4', '6'])
  })

  it('splits upcoming and expired deadlines at today (today counts as upcoming)', () => {
    expect(run({ deadline: 'upcoming' })).toEqual(['1', '3'])
    expect(run({ deadline: 'expired' })).toEqual(['2', '4', '5'])
  })

  it('supports the Dashboard overdue link: expired + open', () => {
    expect(run({ deadline: 'expired', group: 'open' })).toEqual(['2', '4'])
  })
})

describe('sortOpportunities', () => {
  it('sorts by last updated (newest first) by default', () => {
    expect(ids(sortOpportunities(LIST, 'updated'))).toEqual(['6', '5', '4', '3', '2', '1'])
  })

  it('sorts by created date (newest first)', () => {
    const list = [opp('1', { createdAt: '2026-12-09T00:00:00.000Z' }), opp('2')]
    expect(ids(sortOpportunities(list, 'created'))).toEqual(['1', '2'])
  })

  it('sorts by deadline ascending with missing deadlines last', () => {
    expect(ids(sortOpportunities(LIST, 'deadline'))).toEqual(['5', '2', '4', '3', '1', '6'])
  })

  it('does not mutate the input', () => {
    const copy = [...LIST]
    sortOpportunities(LIST, 'deadline')
    expect(LIST).toEqual(copy)
  })
})

describe('countByGroup', () => {
  it('counts each quick-tab group', () => {
    expect(countByGroup(LIST, ['saved', 'in_progress', 'interviewing', 'completed'])).toEqual({
      saved: 2,
      in_progress: 2,
      interviewing: 1,
      completed: 1,
    })
  })
})

describe('opportunityLabel', () => {
  it('joins company and position', async () => {
    const { opportunityLabel } = await import('./opportunities.js')
    expect(opportunityLabel({ company: 'Company A', position: 'Data Intern' })).toBe('Company A · Data Intern')
  })
})
