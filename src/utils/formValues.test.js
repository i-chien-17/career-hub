import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { createRecord } from '../data/workspaceOps.js'
import { fromFormValues, linesToList, listToLines, toFormValues } from './formValues.js'

describe('linesToList / listToLines', () => {
  it('splits lines, trims, and drops blank lines (CRLF too)', () => {
    expect(linesToList(' Built dashboards \r\n\r\n  Wrote SQL\n')).toEqual(['Built dashboards', 'Wrote SQL'])
    expect(linesToList('')).toEqual([])
    expect(linesToList(null)).toEqual([])
  })

  it('joins with newlines', () => {
    expect(listToLines(['a', 'b'])).toBe('a\nb')
    expect(listToLines(null)).toBe('')
  })
})

describe('toFormValues / fromFormValues', () => {
  it('builds empty form state with defaults for a new record', () => {
    const values = toFormValues('opportunities', null, { defaults: { category: 'internship' } })
    expect(values).toMatchObject({ company: '', category: 'internship', status: 'saved', workMode: 'unknown', tags: [], deadline: '' })
  })

  it('maps nulls to empty strings and keeps tag arrays', () => {
    const record = { company: 'A', position: 'B', deadline: null, tags: ['x'], resumeVersionId: null }
    const values = toFormValues('opportunities', record)
    expect(values.deadline).toBe('')
    expect(values.resumeVersionId).toBe('')
    expect(values.tags).toEqual(['x'])
  })

  it('round-trips multiline list fields and integers', () => {
    const record = { type: 'interview', company: 'A', date: '2026-12-01', questions: ['Q1', 'Q2'], round: 2 }
    const values = toFormValues('reviews', record, { multiline: ['questions'] })
    expect(values.questions).toBe('Q1\nQ2')
    expect(values.round).toBe('2')
    expect(fromFormValues({ ...values, questions: 'Q1\n\nQ3 ' }, { multiline: ['questions'] }).questions).toEqual(['Q1', 'Q3'])
  })

  it('produces input the data layer accepts', () => {
    const values = { ...toFormValues('opportunities', null), company: ' A ', position: 'B', category: 'internship', jobUrl: '' }
    const result = createRecord(createEmptyWorkspace(), 'opportunities', fromFormValues(values))
    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ company: 'A', jobUrl: null, deadline: null })
  })
})

describe('opportunity form → createRecord (P4 validation)', () => {
  const submit = (changes, workspace = createEmptyWorkspace()) => {
    const values = { ...toFormValues('opportunities', null), ...changes }
    return createRecord(workspace, 'opportunities', fromFormValues(values), { now: new Date('2026-12-08T00:00:00Z'), createId: () => 'opp-1' })
  }
  const fields = (result) => result.errors.map((e) => e.field).sort()

  it('a blank new form starts as status saved / work mode unknown and fails only on required fields', () => {
    const values = toFormValues('opportunities', null)
    expect(values.status).toBe('saved')
    expect(values.workMode).toBe('unknown')
    expect(values.resumeVersionId).toBe('')
    const result = submit({})
    expect(result.ok).toBe(false)
    expect(fields(result)).toEqual(['category', 'company', 'position'])
  })

  it('rejects unsafe or malformed URLs and impossible dates', () => {
    const result = submit({
      company: 'A', position: 'Intern', category: 'internship',
      jobUrl: 'javascript:alert(1)', sourceUrl: 'not a url', deadline: '2026-02-30',
    })
    expect(fields(result)).toEqual(['deadline', 'jobUrl', 'sourceUrl'])
  })

  it('rejects a resume version that does not exist; "None" saves null', () => {
    expect(fields(submit({ company: 'A', position: 'Intern', category: 'internship', resumeVersionId: 'missing' }))).toEqual(['resumeVersionId'])
    const ok = submit({ company: ' A ', position: 'Intern', category: 'internship', resumeVersionId: '', tags: ['x'] })
    expect(ok.ok).toBe(true)
    expect(ok.record).toMatchObject({ company: 'A', resumeVersionId: null, sourceUrl: null, tags: ['x'] })
  })
})

describe('experience forms → createRecord (P6 validation)', () => {
  const submit = (collection, changes, multiline = []) => {
    const values = { ...toFormValues(collection, null, { multiline }), ...changes }
    return createRecord(createEmptyWorkspace(), collection, fromFormValues(values, { multiline }), {
      now: new Date('2026-12-08T00:00:00Z'),
      createId: () => 'rec-1',
    })
  }

  it('internship: responsibilities are one per line; an empty end date (ongoing) is allowed', () => {
    const result = submit(
      'internships',
      { company: 'A', position: 'Intern', startDate: '2026-06-01', endDate: '', responsibilities: 'Built dashboards\n\n Wrote SQL ' },
      ['responsibilities'],
    )
    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ endDate: null, responsibilities: ['Built dashboards', 'Wrote SQL'] })
  })

  it('internship and project: end date earlier than start date cannot be saved', () => {
    for (const [collection, required] of [['internships', { company: 'A', position: 'B' }], ['projects', { name: 'P' }]]) {
      const result = submit(collection, { ...required, startDate: '2026-06-02', endDate: '2026-06-01' })
      expect(result.ok).toBe(false)
      expect(result.errors.map((e) => e.field)).toEqual(['endDate'])
    }
  })

  it('project and profile links accept only http(s) URLs', () => {
    const project = submit('projects', { name: 'P', githubUrl: 'javascript:alert(1)', demoUrl: 'ftp://example.com' })
    expect(project.errors.map((e) => e.field).sort()).toEqual(['demoUrl', 'githubUrl'])
    const profile = submit('profileItems', { type: 'github', title: 'Code', url: 'data:text/html,hi' })
    expect(profile.errors.map((e) => e.field)).toEqual(['url'])
    expect(submit('profileItems', { type: '', title: '' }).errors.map((e) => e.field).sort()).toEqual(['title', 'type'])
  })
})
