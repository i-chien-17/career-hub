import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION, createEmptyWorkspace } from './schema.js'
import { collectionFieldLabel, errorsByField, fieldLabel, normalizeRecord, validateRecord, validateWorkspace } from './validators.js'

const TS = '2026-12-01T08:00:00.000Z'
const sys = (id) => ({ id, createdAt: TS, updatedAt: TS })

describe('fieldLabel', () => {
  it('humanizes field names', () => {
    expect(fieldLabel('jobUrl')).toBe('Job URL')
    expect(fieldLabel('startDate')).toBe('Start date')
    expect(fieldLabel('resumeVersionId')).toBe('Resume version')
  })
})

describe('collectionFieldLabel', () => {
  it('uses the form wording for collection-specific fields', () => {
    expect(collectionFieldLabel('resumeVersions', 'name')).toBe('Version name')
    expect(collectionFieldLabel('projects', 'name')).toBe('Project name')
    expect(collectionFieldLabel('resumeVersions', 'externalUrl')).toBe('File link')
    expect(collectionFieldLabel('inboxItems', 'url')).toBe('Link')
    expect(collectionFieldLabel('opportunities', 'jobUrl')).toBe('Job URL')
  })

  it('names the form field in required and URL errors', () => {
    const resume = validateRecord('resumeVersions', normalizeRecord('resumeVersions', { name: '' }))
    expect(errorsByField(resume).name).toBe('Version name is required.')
    const project = validateRecord('projects', normalizeRecord('projects', {}))
    expect(errorsByField(project).name).toBe('Project name is required.')
    const link = validateRecord('resumeVersions', normalizeRecord('resumeVersions', { name: 'v1', externalUrl: 'ftp://x' }))
    expect(errorsByField(link).externalUrl).toBe('File link must be a full http:// or https:// URL.')
  })
})

describe('normalizeRecord', () => {
  it('trims text, turns empty strings into null, and fills defaults', () => {
    const record = normalizeRecord('opportunities', {
      company: '  Company A ',
      position: 'Intern',
      category: 'internship',
      location: '   ',
      tags: [' sql ', '', 'python'],
    })
    expect(record.company).toBe('Company A')
    expect(record.location).toBeNull()
    expect(record.tags).toEqual(['sql', 'python'])
    expect(record.status).toBe('saved')
    expect(record.workMode).toBe('unknown')
    expect(record.deadline).toBeNull()
  })

  it('drops unknown fields and keeps system fields', () => {
    const record = normalizeRecord('profileItems', { ...sys('p1'), type: 'github', title: 'Code', hacker: 'x' })
    expect(record).not.toHaveProperty('hacker')
    expect(record.id).toBe('p1')
  })

  it('clears fields that do not apply to the review type when asked', () => {
    const work = normalizeRecord(
      'reviews',
      { type: 'work', company: 'A', date: '2026-12-01', round: 2, format: 'online', questions: ['Q'], workPeriod: 'Summer' },
      { clearInapplicable: true },
    )
    expect(work.round).toBeNull()
    expect(work.format).toBeNull()
    expect(work.questions).toEqual([])
    expect(work.workPeriod).toBe('Summer')

    const interview = normalizeRecord('reviews', { type: 'interview', company: 'A', date: '2026-12-01', workPeriod: 'X' }, { clearInapplicable: true })
    expect(interview.workPeriod).toBeNull()
  })

  it('converts numeric strings for integer fields', () => {
    expect(normalizeRecord('reviews', { round: ' 2 ' }).round).toBe(2)
    expect(normalizeRecord('reviews', { round: '' }).round).toBeNull()
  })

  it('clears times for all-day events when asked', () => {
    const event = normalizeRecord('calendarEvents', { title: 'E', type: 'task', startDate: '2026-12-08', allDay: true, startTime: '09:00' }, { clearInapplicable: true })
    expect(event.startTime).toBeNull()
  })
})

describe('validateRecord', () => {
  const opportunity = (overrides = {}) => normalizeRecord('opportunities', { company: 'A', position: 'B', category: 'internship', ...overrides })

  it('accepts a minimal valid record', () => {
    expect(validateRecord('opportunities', opportunity())).toEqual([])
  })

  it('requires non-empty required strings after trimming', () => {
    const errors = errorsByField(validateRecord('opportunities', opportunity({ company: '   ' })))
    expect(errors.company).toBe('Company is required.')
  })

  it('rejects unsupported enum values, bad dates, and unsafe URLs', () => {
    const errors = errorsByField(
      validateRecord('opportunities', opportunity({ status: 'ghosted', deadline: '2026-02-30', jobUrl: 'javascript:alert(1)' })),
    )
    expect(errors.status).toMatch(/unsupported value/)
    expect(errors.deadline).toMatch(/valid date/)
    expect(errors.jobUrl).toMatch(/http/)
  })

  it('rejects endDate before startDate', () => {
    const record = normalizeRecord('internships', { company: 'A', position: 'B', startDate: '2026-12-10', endDate: '2026-12-09' })
    expect(errorsByField(validateRecord('internships', record)).endDate).toMatch(/earlier/)
    const same = normalizeRecord('internships', { company: 'A', position: 'B', startDate: '2026-12-10', endDate: '2026-12-10' })
    expect(validateRecord('internships', same)).toEqual([])
  })

  describe('calendar event time rules', () => {
    const event = (overrides) => normalizeRecord('calendarEvents', { title: 'E', type: 'interview', startDate: '2026-12-08', ...overrides })

    it('all-day events cannot have times', () => {
      const errors = errorsByField(validateRecord('calendarEvents', event({ allDay: true, startTime: '09:00' })))
      expect(errors.startTime).toMatch(/All-day/)
    })

    it('timed events need a start time', () => {
      const errors = errorsByField(validateRecord('calendarEvents', event({ allDay: false })))
      expect(errors.startTime).toMatch(/required/)
    })

    it('end time must not be before start time on the same day', () => {
      const errors = errorsByField(validateRecord('calendarEvents', event({ allDay: false, startTime: '14:00', endTime: '13:00' })))
      expect(errors.endTime).toMatch(/earlier/)
    })

    it('allows an earlier clock time when the event ends on a later day', () => {
      const record = event({ allDay: false, startTime: '22:00', endTime: '01:00', endDate: '2026-12-09' })
      expect(validateRecord('calendarEvents', record)).toEqual([])
    })

    it('rejects invalid time strings', () => {
      const errors = errorsByField(validateRecord('calendarEvents', event({ allDay: false, startTime: '25:00' })))
      expect(errors.startTime).toMatch(/HH:mm/)
    })
  })

  describe('review rules', () => {
    const review = (overrides) => normalizeRecord('reviews', { type: 'interview', company: 'A', date: '2026-12-01', ...overrides })

    it('requires type, company, and date; position is optional', () => {
      const errors = errorsByField(validateRecord('reviews', normalizeRecord('reviews', {})))
      expect(Object.keys(errors)).toEqual(expect.arrayContaining(['type', 'company', 'date']))
      expect(errors.position).toBeUndefined()
    })

    it('round must be an integer of at least 1', () => {
      expect(errorsByField(validateRecord('reviews', review({ round: 0 }))).round).toMatch(/at least 1/)
      expect(errorsByField(validateRecord('reviews', review({ round: 1.5 }))).round).toMatch(/whole number/)
      expect(validateRecord('reviews', review({ round: 3, format: 'phone' }))).toEqual([])
    })

    it('rejects interview-only values on work reviews (no silent clearing)', () => {
      const errors = errorsByField(validateRecord('reviews', review({ type: 'work', round: 1, format: 'online' })))
      expect(errors.round).toMatch(/does not apply to work reviews/)
      expect(errors.format).toMatch(/does not apply/)
    })

    it('rejects work-only values on interview reviews', () => {
      expect(errorsByField(validateRecord('reviews', review({ workPeriod: 'Summer' }))).workPeriod).toMatch(/interview reviews/)
    })
  })

  it('checks references against the workspace when given', () => {
    const workspace = createEmptyWorkspace()
    const errors = errorsByField(validateRecord('opportunities', opportunity({ resumeVersionId: 'missing' }), { workspace }))
    expect(errors.resumeVersionId).toMatch(/no resume version/)
  })
})

describe('validateWorkspace', () => {
  const base = () => ({ ...createEmptyWorkspace(), lastUpdatedAt: TS })

  it('accepts an empty workspace', () => {
    expect(validateWorkspace(base()).ok).toBe(true)
  })

  it('rejects non-objects and unsupported versions', () => {
    expect(validateWorkspace([]).errors[0].code).toBe('invalid_root')
    expect(validateWorkspace(null).errors[0].code).toBe('invalid_root')
    expect(validateWorkspace({ ...base(), schemaVersion: SCHEMA_VERSION + 1 }).errors[0].code).toBe('unsupported_version')
    expect(validateWorkspace({ ...base(), schemaVersion: 1 }).errors[0].code).toBe('unsupported_version') // migrate first
  })

  it('reports missing collections', () => {
    const data = base()
    delete data.reviews
    const result = validateWorkspace(data)
    expect(result.ok).toBe(false)
    expect(result.errors[0]).toMatchObject({ code: 'missing_collection', path: 'reviews' })
  })

  it('fills missing optional fields and drops unknown fields', () => {
    const data = base()
    data.profileItems = [{ ...sys('p1'), type: 'github', title: 'Code', extra: true }]
    const result = validateWorkspace(data)
    expect(result.ok).toBe(true)
    expect(result.workspace.profileItems[0]).toEqual({ ...sys('p1'), type: 'github', title: 'Code', url: null, description: null })
  })

  it('requires system fields on every record', () => {
    const data = base()
    data.profileItems = [{ type: 'github', title: 'Code', createdAt: 'yesterday' }]
    const fields = validateWorkspace(data).errors.map((error) => error.field)
    expect(fields).toEqual(expect.arrayContaining(['id', 'createdAt', 'updatedAt']))
  })

  it('reports duplicate IDs within a collection with location', () => {
    const data = base()
    data.profileItems = [
      { ...sys('dup'), type: 'github', title: 'A' },
      { ...sys('dup'), type: 'other', title: 'B' },
    ]
    const error = validateWorkspace(data).errors.find((e) => e.code === 'duplicate_id')
    expect(error).toMatchObject({ path: 'profileItems[1]', id: 'dup' })
  })

  it('rejects dangling references and names the record and field', () => {
    const data = base()
    data.reviews = [{ ...sys('9f2c1234-aaaa'), type: 'interview', company: 'A', date: '2026-12-01', opportunityId: 'nope' }]
    const result = validateWorkspace(data)
    expect(result.ok).toBe(false)
    const error = result.errors.find((e) => e.code === 'dangling_reference')
    expect(error).toMatchObject({ path: 'reviews[0]', field: 'opportunityId' })
    expect(error.message).toBe('reviews[0] (id: 9f2c1234…) · opportunityId: no opportunity with this ID.')
  })

  it('locates field errors, e.g. an invalid date', () => {
    const data = base()
    data.calendarEvents = [{ ...sys('e1'), title: 'E', type: 'task', startDate: '2026-13-01', allDay: true }]
    const error = validateWorkspace(data).errors[0]
    expect(error).toMatchObject({ code: 'invalid_field', path: 'calendarEvents[0]', field: 'startDate' })
    expect(error.message).toContain('calendarEvents[0] (id: e1) · startDate')
  })

  it('reports non-object records', () => {
    const data = base()
    data.projects = ['not a record']
    expect(validateWorkspace(data).errors[0]).toMatchObject({ code: 'invalid_record', path: 'projects[0]' })
  })
})
