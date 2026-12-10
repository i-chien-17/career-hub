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

  it('keeps knowledge link lists as arrays so editing a linked item still saves (V0.2)', () => {
    let ws = createEmptyWorkspace()
    const project = createRecord(ws, 'projects', { name: 'Dashboard' })
    ws = project.workspace
    const knowledge = createRecord(ws, 'knowledgeItems', { title: 'SQL', category: 'skill_note', relatedProjectIds: [project.record.id] })
    const values = toFormValues('knowledgeItems', knowledge.record)
    expect(values.relatedProjectIds).toEqual([project.record.id])
    expect(values.relatedInternshipIds).toEqual([])
    const saved = createRecord(knowledge.workspace, 'knowledgeItems', fromFormValues({ ...values, title: 'SQL 2' }))
    expect(saved.ok).toBe(true)
    expect(saved.record.relatedProjectIds).toEqual([project.record.id])
  })

  it('maps opportunity ratings to strings and back to numbers', () => {
    const values = { ...toFormValues('opportunities', null), company: 'A', position: 'B', category: 'internship', interestRating: '4' }
    expect(toFormValues('opportunities', null).interestRating).toBe('')
    const result = createRecord(createEmptyWorkspace(), 'opportunities', fromFormValues(values))
    expect(result.record).toMatchObject({ interestRating: 4, skillMatchRating: null, evaluatedAt: null })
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

describe('event form → createRecord (P8 all-day / timed validation)', () => {
  const submit = (changes) => {
    const values = { ...toFormValues('calendarEvents', null, { defaults: { startDate: '2026-12-10' } }), ...changes }
    return createRecord(createEmptyWorkspace(), 'calendarEvents', fromFormValues(values), { createId: () => 'e1' })
  }
  const fields = (result) => (result.ok ? [] : result.errors.map((e) => e.field).sort())

  it('a new event starts all-day, upcoming, with the clicked date prefilled', () => {
    const values = toFormValues('calendarEvents', null, { defaults: { startDate: '2026-12-10' } })
    expect(values).toMatchObject({ allDay: true, status: 'upcoming', startDate: '2026-12-10', startTime: '', endDate: '' })
  })

  it('all-day: times left in the hidden inputs are cleared on save', () => {
    const result = submit({ title: 'Fair', type: 'career_event', allDay: true, startTime: '10:00', endTime: '12:00' })
    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ allDay: true, startTime: null, endTime: null, endDate: null, startDate: '2026-12-10' })
  })

  it('timed: start time is required; end time is optional', () => {
    expect(fields(submit({ title: 'Call', type: 'interview', allDay: false }))).toEqual(['startTime'])
    const ok = submit({ title: 'Call', type: 'interview', allDay: false, startTime: '14:00' })
    expect(ok.ok).toBe(true)
    expect(ok.record).toMatchObject({ startTime: '14:00', endTime: null })
  })

  it('same-day end time before start time is rejected; across days it is allowed', () => {
    expect(fields(submit({ title: 'X', type: 'other', allDay: false, startTime: '14:00', endTime: '13:00' }))).toEqual(['endTime'])
    expect(submit({ title: 'X', type: 'other', allDay: false, startTime: '22:00', endTime: '01:00', endDate: '2026-12-11' }).ok).toBe(true)
  })

  it('end date before start date, missing title/type, and invalid times are rejected', () => {
    expect(fields(submit({ title: '', type: '', endDate: '2026-12-09' }))).toEqual(['endDate', 'title', 'type'])
    expect(fields(submit({ title: 'X', type: 'other', allDay: false, startTime: '25:00' }))).toEqual(['startTime'])
  })
})

describe('objectList fields (V0.3 Coffee Chat questions)', () => {
  const question = { id: 'q1', builtinKey: 'role.success', text: 'How is success measured?', answer: 'OKRs', sortOrder: 0 }

  it('keeps the stored array as is and starts empty for a new record', () => {
    expect(toFormValues('coffeeChats', null).selectedQuestions).toEqual([])
    const values = toFormValues('coffeeChats', { meetingDate: '2026-12-10', selectedQuestions: [question] })
    expect(values.selectedQuestions).toEqual([question])
  })

  it('round-trips through the data layer without losing questions', () => {
    const values = toFormValues('coffeeChats', null, { defaults: { meetingDate: '2026-12-10' } })
    const result = createRecord(createEmptyWorkspace(), 'coffeeChats', { ...fromFormValues(values), selectedQuestions: [question] })
    expect(result.ok).toBe(true)
    const again = toFormValues('coffeeChats', result.record)
    expect(again.selectedQuestions).toEqual([question])
    expect(again.meetingType).toBe('')
  })
})
