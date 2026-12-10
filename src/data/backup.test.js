import { describe, expect, it } from 'vitest'
import { buildDemoWorkspace } from './demoData.js'
import { MAX_REPORTED_ERRORS, countRecords, exportFilename, parseBackup, serializeWorkspace } from './backup.js'
import { SCHEMA_VERSION, createEmptyWorkspace } from './schema.js'

const NOW = new Date(2026, 11, 8, 9, 0)
let n = 0
const demo = () => buildDemoWorkspace({ now: NOW, createId: () => `id-${++n}` })
const text = (data) => JSON.stringify(data)
const clone = (data) => JSON.parse(JSON.stringify(data))

const ts = '2026-12-01T00:00:00.000Z'
const opportunity = (id, overrides = {}) => ({ id, createdAt: ts, updatedAt: ts, company: 'A', position: 'Intern', category: 'internship', ...overrides })

describe('export', () => {
  it('uses the dated Personal filename', () => {
    expect(exportFilename('2026-12-08')).toBe('career-hub-personal-2026-12-08.json')
  })

  it('round-trips: export text → parse gives the same workspace', () => {
    const workspace = demo()
    const result = parseBackup(serializeWorkspace(workspace))
    expect(result.ok).toBe(true)
    expect(result.workspace).toEqual(workspace)
    expect(result.summary.counts).toEqual(countRecords(workspace))
    expect(result.summary.total).toBe(Object.values(countRecords(workspace)).reduce((a, b) => a + b, 0))
    expect(result.summary.lastUpdatedAt).toBe(workspace.lastUpdatedAt)
  })
})

describe('parseBackup — rejects (02 §B12.2)', () => {
  it('empty and malformed JSON', () => {
    expect(parseBackup('')).toMatchObject({ ok: false, message: 'The file is empty.' })
    const bad = parseBackup('{"schemaVersion": 1,')
    expect(bad.ok).toBe(false)
    expect(bad.message).toMatch(/not valid JSON/)
  })

  it('non-object roots', () => {
    for (const root of ['[]', '"text"', '42', 'null']) {
      expect(parseBackup(root)).toMatchObject({ ok: false, message: 'The data is not a Career Hub workspace object.' })
    }
  })

  it('unsupported, missing, or non-integer schema versions', () => {
    const newer = SCHEMA_VERSION + 1
    expect(parseBackup(text({ ...createEmptyWorkspace(), schemaVersion: newer })).message).toMatch(new RegExp(`newer version.*schema ${newer}`))
    expect(parseBackup(text({ ...createEmptyWorkspace(), schemaVersion: '1' })).message).toMatch(/Unknown schema version/)
    const { schemaVersion: _omit, ...noVersion } = createEmptyWorkspace()
    expect(parseBackup(text(noVersion)).ok).toBe(false)
  })

  it('missing collections or collections that are not lists', () => {
    const data = createEmptyWorkspace()
    delete data.reviews
    data.projects = {}
    const result = parseBackup(text(data))
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual(['"projects" is missing or is not a list.', '"reviews" is missing or is not a list.'])
  })

  it('bad enums, dates, and URLs, each located', () => {
    const data = createEmptyWorkspace()
    data.opportunities = [opportunity('o1', { status: 'Applied', deadline: '2026-13-01', jobUrl: 'javascript:alert(1)' })]
    const result = parseBackup(text(data))
    expect(result.ok).toBe(false)
    expect(result.totalErrors).toBe(3)
    expect(result.errors.every((e) => e.startsWith('opportunities[0] (id: o1) · '))).toBe(true)
    expect(result.errors.join('\n')).toMatch(/status/)
    expect(result.errors.join('\n')).toMatch(/deadline/)
    expect(result.errors.join('\n')).toMatch(/jobUrl/)
  })

  it('missing system fields and duplicate IDs', () => {
    const data = createEmptyWorkspace()
    data.opportunities = [opportunity('dup'), opportunity('dup'), { company: 'B', position: 'X', category: 'other' }]
    const result = parseBackup(text(data))
    expect(result.ok).toBe(false)
    expect(result.errors.some((e) => /duplicate ID/.test(e))).toBe(true)
    expect(result.errors.some((e) => e.startsWith('opportunities[2] · id'))).toBe(true)
  })

  it('dangling references are rejected, not cleared', () => {
    const data = clone(demo())
    data.reviews[0].opportunityId = 'missing-opportunity'
    const result = parseBackup(text(data))
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual([expect.stringMatching(/^reviews\[0\] \(id: .+\) · opportunityId: no opportunity with this ID\.$/)])
  })

  it('reports at most 10 errors plus the total', () => {
    const data = createEmptyWorkspace()
    data.opportunities = Array.from({ length: 15 }, (_, i) => opportunity(`o${i}`, { category: 'bogus' }))
    const result = parseBackup(text(data))
    expect(result.errors).toHaveLength(MAX_REPORTED_ERRORS)
    expect(result.totalErrors).toBe(15)
    expect(result.message).toBe('The backup has 15 problems. Nothing was imported.')
  })
})

describe('parseBackup — accepts', () => {
  it('fills missing optional fields, drops unknown fields, and tolerates a BOM', () => {
    const data = createEmptyWorkspace()
    data.opportunities = [{ ...opportunity('o1'), extra: 'dropped' }]
    data.unknownRoot = true
    const result = parseBackup(`\uFEFF${text(data)}`)
    expect(result.ok).toBe(true)
    expect(result.workspace.opportunities[0]).toMatchObject({ id: 'o1', status: 'saved', tags: [], deadline: null })
    expect(result.workspace.opportunities[0]).not.toHaveProperty('extra')
    expect(result.workspace).not.toHaveProperty('unknownRoot')
    expect(result.summary.counts.opportunities).toBe(1)
  })
})
