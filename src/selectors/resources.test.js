/**
 * Resource Directory selectors (V0.4 F02: FR-RD-03, FR-RD-06, FR-RD-07).
 */
import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { createRecord, deleteRecord } from '../data/workspaceOps.js'
import {
  DEFAULT_RESOURCE_QUERY,
  countResourcesByCategory,
  filterResources,
  findDuplicateUrl,
  hasActiveResourceFilters,
  normalizeUrl,
  parseResourceQuery,
  resourceHref,
  sortResources,
  toResourceSearchParams,
} from './resources.js'

const T = new Date('2026-12-11T01:00:00.000Z')
let n = 0
const createId = () => `r-${++n}`

function add(ws, collection, input, now = T) {
  const result = createRecord(ws, collection, input, { now, createId })
  expect(result.errors ?? []).toEqual([])
  return [result.workspace, result.record]
}

function sample() {
  let ws = createEmptyWorkspace()
  let fintech, acme, analyst, jobs, course, filings
  ;[ws, fintech] = add(ws, 'industries', { name: 'Fintech' })
  ;[ws, acme] = add(ws, 'companies', { name: 'Acme' })
  ;[ws, analyst] = add(ws, 'roles', { name: 'Analyst' })
  ;[ws, jobs] = add(ws, 'resources', {
    name: 'Job Board',
    url: 'https://www.jobs.example.com/search/',
    category: 'job_platform',
    tags: ['Daily'],
    roleIds: [analyst.id],
  })
  ;[ws, course] = add(
    ws,
    'resources',
    {
      name: 'analytics course',
      url: 'https://learn.example.com/sql',
      category: 'learning',
      description: 'SQL window functions',
      tags: ['sql'],
      industryIds: [fintech.id],
      roleIds: [analyst.id],
    },
    new Date('2026-12-12T00:00:00Z'),
  )
  ;[ws, filings] = add(
    ws,
    'resources',
    { name: 'Acme filings', url: 'https://ir.acme.example/reports', category: 'company_research', notes: 'Annual report', companyIds: [acme.id] },
    new Date('2026-12-10T00:00:00Z'),
  )
  return { ws, fintech, acme, analyst, jobs, course, filings }
}

const ids = (records) => records.map((record) => record.id)

describe('normalizeUrl (FR-RD-07)', () => {
  it('ignores scheme, www, host case, default port, trailing slash, and fragment', () => {
    const key = 'jobs.example.com/search?q=data'
    for (const url of [
      'https://jobs.example.com/search?q=data',
      'http://jobs.example.com/search?q=data',
      'https://WWW.Jobs.Example.com/search/?q=data',
      'https://jobs.example.com:443/search?q=data#top',
      '  https://jobs.example.com/search//?q=data  ',
    ]) {
      expect(normalizeUrl(url)).toBe(key)
    }
    expect(normalizeUrl('https://example.com/')).toBe('example.com')
    expect(normalizeUrl('https://example.com')).toBe('example.com')
  })

  it('keeps the path case, query, and non-default ports', () => {
    expect(normalizeUrl('https://example.com/Docs')).not.toBe(normalizeUrl('https://example.com/docs'))
    expect(normalizeUrl('https://example.com/a?x=1')).not.toBe(normalizeUrl('https://example.com/a?x=2'))
    expect(normalizeUrl('https://example.com:8080/')).toBe('example.com:8080')
  })

  it('returns null for empty, relative, or non-http(s) values', () => {
    for (const value of [undefined, null, '', '   ', 'example.com', '/path', 'javascript:alert(1)', 'mailto:a@b.c', 'ftp://example.com']) {
      expect(normalizeUrl(value)).toBeNull()
    }
  })
})

describe('findDuplicateUrl (FR-RD-07)', () => {
  it('finds resources with the same normalized URL', () => {
    const { ws, jobs } = sample()
    expect(ids(findDuplicateUrl(ws, 'http://jobs.example.com/search'))).toEqual([jobs.id])
  })

  it('excludes the record being edited and ignores invalid input', () => {
    const { ws, jobs } = sample()
    expect(findDuplicateUrl(ws, jobs.url, jobs.id)).toEqual([])
    expect(findDuplicateUrl(ws, 'jobs.example.com/search')).toEqual([])
    expect(findDuplicateUrl(ws, '')).toEqual([])
  })
})

describe('query params', () => {
  it('parses known values and drops invalid category or sort', () => {
    const query = parseResourceQuery(new URLSearchParams('q=sql&category=learning&tag=x&industry=i1&company=c1&role=r1&sort=added'))
    expect(query).toEqual({ q: 'sql', category: 'learning', tag: 'x', industry: 'i1', company: 'c1', role: 'r1', sort: 'added' })
    expect(parseResourceQuery(new URLSearchParams('category=nope&sort=bad&q=%20%20'))).toEqual(DEFAULT_RESOURCE_QUERY)
  })

  it('serializes only values that differ from the defaults', () => {
    expect(toResourceSearchParams({ ...DEFAULT_RESOURCE_QUERY, role: 'r1', sort: 'updated' }).toString()).toBe('role=r1&sort=updated')
    expect(toResourceSearchParams(DEFAULT_RESOURCE_QUERY).toString()).toBe('')
  })

  it('treats search, tag, and entity filters as active, but not category or sort', () => {
    expect(hasActiveResourceFilters(DEFAULT_RESOURCE_QUERY)).toBe(false)
    expect(hasActiveResourceFilters({ ...DEFAULT_RESOURCE_QUERY, category: 'learning', sort: 'added' })).toBe(false)
    for (const key of ['q', 'tag', 'industry', 'company', 'role']) {
      expect(hasActiveResourceFilters({ ...DEFAULT_RESOURCE_QUERY, [key]: 'x' })).toBe(true)
    }
  })

  it('builds detail links', () => {
    expect(resourceHref('abc')).toBe('/resources/abc')
  })
})

describe('filterResources (FR-RD-03, FR-RD-06)', () => {
  const run = (ws, changes) => ids(filterResources(ws.resources, { ...DEFAULT_RESOURCE_QUERY, ...changes }))

  it('filters by category and tag (tag ignores case)', () => {
    const { ws, course, filings } = sample()
    expect(run(ws, { category: 'company_research' })).toEqual([filings.id])
    expect(run(ws, { tag: 'SQL' })).toEqual([course.id])
  })

  it('filters by linked industry, company, and role, combined', () => {
    const { ws, fintech, acme, analyst, jobs, course, filings } = sample()
    expect(run(ws, { industry: fintech.id })).toEqual([course.id])
    expect(run(ws, { company: acme.id })).toEqual([filings.id])
    expect(run(ws, { role: analyst.id })).toEqual([jobs.id, course.id])
    expect(run(ws, { role: analyst.id, category: 'job_platform' })).toEqual([jobs.id])
    expect(run(ws, { role: analyst.id, company: acme.id })).toEqual([])
  })

  it('searches name, URL, description, notes, and tags; every term must match', () => {
    const { ws, jobs, course, filings } = sample()
    expect(run(ws, { q: 'window' })).toEqual([course.id])
    expect(run(ws, { q: 'ANNUAL' })).toEqual([filings.id])
    expect(run(ws, { q: 'jobs.example' })).toEqual([jobs.id])
    expect(run(ws, { q: 'daily' })).toEqual([jobs.id])
    expect(run(ws, { q: 'sql course' })).toEqual([course.id])
    expect(run(ws, { q: 'sql filings' })).toEqual([])
  })

  it('stops matching a deleted entity once its links are cleared', () => {
    const { ws, fintech } = sample()
    const result = deleteRecord(ws, 'industries', fintech.id)
    expect(run(result.workspace, { industry: fintech.id })).toEqual([])
  })
})

describe('sortResources and counts', () => {
  it('sorts by name (case-insensitive), added, or updated', () => {
    const { ws, jobs, course, filings } = sample()
    expect(ids(sortResources(ws.resources, 'name'))).toEqual([filings.id, course.id, jobs.id])
    expect(ids(sortResources(ws.resources, 'added'))).toEqual([course.id, jobs.id, filings.id])
    expect(ids(sortResources(ws.resources, 'updated'))).toEqual([course.id, jobs.id, filings.id])
  })

  it('counts every category', () => {
    const { ws } = sample()
    expect(countResourcesByCategory(ws.resources)).toEqual({
      job_platform: 1,
      learning: 1,
      technical: 0,
      career_insight: 0,
      industry_research: 0,
      company_research: 1,
    })
  })
})
