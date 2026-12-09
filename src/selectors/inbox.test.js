import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { validateWorkspace } from '../data/validators.js'
import { createRecord, deleteRecord, updateRecord } from '../data/workspaceOps.js'
import {
  DEFAULT_INBOX_QUERY,
  countInboxViews,
  filterInboxItems,
  hasActiveInboxFilters,
  parseInboxQuery,
  sortInboxItems,
  toInboxSearchParams,
} from './inbox.js'

const item = (id, overrides) => ({
  id,
  content: `Item ${id}`,
  type: 'other',
  url: null,
  archivedAt: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...overrides,
})

describe('query', () => {
  it('parses known values and drops defaults when serializing', () => {
    expect(parseInboxQuery(new URLSearchParams('view=archived&type=goal&q=sql'))).toEqual({ view: 'archived', q: 'sql', type: 'goal' })
    expect(parseInboxQuery(new URLSearchParams('view=bogus&type=bogus'))).toEqual(DEFAULT_INBOX_QUERY)
    expect(toInboxSearchParams({ view: 'inbox', q: 'x', type: '' }).toString()).toBe('q=x')
    expect(hasActiveInboxFilters(DEFAULT_INBOX_QUERY)).toBe(false)
    expect(hasActiveInboxFilters({ ...DEFAULT_INBOX_QUERY, type: 'idea' })).toBe(true)
  })
})

describe('filter, sort, count', () => {
  const items = [
    item('old', { createdAt: '2026-11-01T00:00:00.000Z', type: 'idea', content: 'Portfolio case study' }),
    item('new', { createdAt: '2026-12-05T00:00:00.000Z', type: 'resource', url: 'https://example.com/sql-course' }),
    item('arch1', { archivedAt: '2026-12-02T00:00:00.000Z' }),
    item('arch2', { archivedAt: '2026-12-06T00:00:00.000Z', createdAt: '2026-10-01T00:00:00.000Z' }),
  ]
  const run = (query) => sortInboxItems(filterInboxItems(items, { ...DEFAULT_INBOX_QUERY, ...query }), query.view ?? 'inbox').map((i) => i.id)

  it('hides archived items by default; the archived view shows only them', () => {
    expect(run({})).toEqual(['new', 'old'])
    expect(run({ view: 'archived' })).toEqual(['arch2', 'arch1'])
    expect(countInboxViews(items)).toEqual({ inbox: 2, archived: 2 })
  })

  it('filters by type and searches content and URL', () => {
    expect(run({ type: 'idea' })).toEqual(['old'])
    expect(run({ q: 'SQL' })).toEqual(['new'])
    expect(run({ q: 'case portfolio' })).toEqual(['old'])
  })
})

describe('inbox records', () => {
  const T = { now: new Date('2026-12-09T00:00:00.000Z') }

  it('validates content and URL, archives via archivedAt, and survives export/import', () => {
    let ws = createEmptyWorkspace()
    const bad = createRecord(ws, 'inboxItems', { content: '  ', url: 'ftp://x' }, T)
    expect(bad.errors.map((e) => e.field).sort()).toEqual(['content', 'url'])

    const ok = createRecord(ws, 'inboxItems', { content: 'Ask about SQL' }, T)
    expect(ok.record).toMatchObject({ type: 'other', archivedAt: null, url: null })
    ws = ok.workspace

    const later = { now: new Date('2026-12-10T00:00:00.000Z') }
    const archived = updateRecord(ws, 'inboxItems', ok.record.id, { archivedAt: later.now.toISOString() }, later)
    expect(archived.record.archivedAt).toBe('2026-12-10T00:00:00.000Z')
    expect(archived.record.updatedAt).toBe('2026-12-10T00:00:00.000Z')
    ws = archived.workspace

    const imported = validateWorkspace(JSON.parse(JSON.stringify(ws)))
    expect(imported.ok).toBe(true)
    expect(imported.workspace.inboxItems).toEqual(ws.inboxItems)

    expect(deleteRecord(ws, 'inboxItems', ok.record.id).workspace.inboxItems).toEqual([])
  })
})
