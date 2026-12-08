import { describe, expect, it } from 'vitest'
import { createEmptyWorkspace } from '../data/schema.js'
import { createRecord, updateRecord } from '../data/workspaceOps.js'
import { addDays } from '../utils/date.js'
import {
  DEFAULT_REVIEW_QUERY,
  buildPublishingCopy,
  describeInterviewStage,
  filterReviews,
  findDiscardedFields,
  listReviewCompanies,
  parseReviewQuery,
  reviewTitle,
  sortReviews,
} from './reviews.js'

const base = {
  id: 'r1',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
  company: 'Harborview Consulting',
  position: 'Business Analyst Intern',
  date: '2026-12-02',
  highlights: null,
  reflection: null,
  advice: null,
  tags: [],
  opportunityId: null,
  stage: null,
  round: null,
  format: null,
  process: null,
  questions: [],
  workPeriod: null,
  roleDescription: null,
  publishStatus: 'draft',
  publishPlatform: null,
  publishUrl: null,
  publishedDate: null,
}

const interview = {
  ...base,
  type: 'interview',
  opportunityId: 'opp-secret-id',
  stage: 'First round (HR + case)',
  round: 1,
  format: 'on_site',
  process: '15 min HR questions, then a case.',
  questions: ['Why consulting?', '  Estimate the market size.  ', ''],
  highlights: 'Structured the case clearly.',
  reflection: 'Need faster math.',
  advice: 'Ask clarifying questions.',
  tags: ['consulting-secret-tag'],
  publishStatus: 'ready',
  publishPlatform: 'Example Forum',
  publishUrl: 'https://example.com/post',
  publishedDate: '2026-12-05',
}

const work = {
  ...base,
  id: 'r2',
  type: 'work',
  company: 'Brightline Research',
  position: null,
  date: '2026-09-15',
  workPeriod: '2026/07 – 2026/09',
  roleDescription: 'Cleaned survey data and built charts.',
  advice: 'Document your steps.',
}

describe('buildPublishingCopy (02 §B7.1)', () => {
  it('interview: fields in the specified order, numbered questions, blank items skipped', () => {
    expect(buildPublishingCopy(interview)).toBe(
      [
        'Interview Review — Harborview Consulting · Business Analyst Intern',
        'Date: Dec 2, 2026',
        'Stage / Round: First round (HR + case) / Round 1',
        'Format: On-site',
        'Process\n15 min HR questions, then a case.',
        'Questions\n1. Why consulting?\n2. Estimate the market size.',
        'Highlights\nStructured the case clearly.',
        'Reflection\nNeed faster math.',
        'Advice\nAsk clarifying questions.',
      ].join('\n\n'),
    )
  })

  it('work: heading without position, only non-empty fields', () => {
    expect(buildPublishingCopy(work)).toBe(
      [
        'Work Review — Brightline Research',
        'Work Period: 2026/07 – 2026/09',
        'Work Experience\nCleaned survey data and built charts.',
        'Advice\nDocument your steps.',
      ].join('\n\n'),
    )
  })

  it('never includes tags, opportunity link, publish fields, or system fields', () => {
    const copy = buildPublishingCopy(interview)
    for (const hidden of ['consulting-secret-tag', 'opp-secret-id', 'Example Forum', 'example.com/post', 'Ready', 'r1', '2026-12-01T']) {
      expect(copy).not.toContain(hidden)
    }
  })

  it('stage-only or round-only interviews still produce a Stage / Round line', () => {
    expect(buildPublishingCopy({ ...interview, round: null })).toContain('Stage / Round: First round (HR + case)\n')
    expect(buildPublishingCopy({ ...interview, stage: '  ' })).toContain('Stage / Round: Round 1\n')
  })

  it('does not modify the review', () => {
    const snapshot = JSON.stringify(interview)
    buildPublishingCopy(interview)
    expect(JSON.stringify(interview)).toBe(snapshot)
  })
})

describe('review list helpers', () => {
  it('reviewTitle and describeInterviewStage', () => {
    expect(reviewTitle(work)).toBe('Brightline Research')
    expect(reviewTitle(interview)).toBe('Harborview Consulting · Business Analyst Intern')
    expect(describeInterviewStage(interview)).toBe('Round 1 · First round (HR + case)')
    expect(describeInterviewStage(work)).toBe('')
  })

  it('parseReviewQuery ignores unknown values', () => {
    expect(parseReviewQuery(new URLSearchParams('type=work&date=7d&publish=ready&company=Acme'))).toEqual({
      ...DEFAULT_REVIEW_QUERY,
      type: 'work',
      publish: 'ready',
      company: 'Acme',
    })
  })

  it('lists unique companies case-insensitively', () => {
    const list = [interview, work, { ...work, id: 'r3', company: 'harborview consulting ' }]
    expect(listReviewCompanies(list)).toEqual(['Brightline Research', 'Harborview Consulting'])
  })

  it('filters by type, company (case-insensitive), publish status, and date range', () => {
    const list = [interview, work]
    const run = (q) => filterReviews(list, { ...DEFAULT_REVIEW_QUERY, ...q }, '2026-12-08', addDays).map((r) => r.id)
    expect(run({ type: 'work' })).toEqual(['r2'])
    expect(run({ company: 'HARBORVIEW consulting' })).toEqual(['r1'])
    expect(run({ publish: 'ready' })).toEqual(['r1'])
    expect(run({ date: '30d' })).toEqual(['r1'])
    expect(run({ date: '90d' })).toEqual(['r1', 'r2'])
  })

  it('sorts newest first', () => {
    expect(sortReviews([work, interview]).map((r) => r.id)).toEqual(['r1', 'r2'])
  })
})

describe('publishing workflow keeps the stored review (P7 done-when)', () => {
  const seed = () => {
    const input = { ...interview, opportunityId: null }
    const created = createRecord(createEmptyWorkspace(), 'reviews', input, { now: new Date('2026-12-02T00:00:00Z'), createId: () => 'r1' })
    expect(created.ok).toBe(true)
    return created
  }

  it('generating and editing the copy changes nothing in the workspace', () => {
    const { workspace, record } = seed()
    const before = JSON.stringify(workspace)
    let copy = buildPublishingCopy(record)
    copy = copy.replace('Harborview Consulting', '[Company]') // user edits the copy only
    expect(copy).toContain('[Company]')
    expect(JSON.stringify(workspace)).toBe(before)
  })

  it('saving only publish fields leaves every note field as it was', () => {
    const { workspace, record } = seed()
    const result = updateRecord(
      workspace,
      'reviews',
      record.id,
      { publishStatus: 'published', publishPlatform: 'Forum', publishUrl: 'https://example.com/p/1', publishedDate: '2026-12-08' },
      { now: new Date('2026-12-08T00:00:00Z') },
    )
    expect(result.ok && result.changed).toBe(true)
    const PUBLISH = ['publishStatus', 'publishPlatform', 'publishUrl', 'publishedDate', 'updatedAt']
    const without = (r) => Object.fromEntries(Object.entries(r).filter(([key]) => !PUBLISH.includes(key)))
    expect(without(result.record)).toEqual(without(record))
    const { publishStatus, publishPlatform, publishUrl, publishedDate } = result.record
    expect({ publishStatus, publishPlatform, publishUrl, publishedDate }).toEqual({
      publishStatus: 'published', publishPlatform: 'Forum', publishUrl: 'https://example.com/p/1', publishedDate: '2026-12-08',
    })
  })

  it('changing type to work clears interview-only fields on save', () => {
    const { workspace, record } = seed()
    const result = updateRecord(workspace, 'reviews', record.id, { ...record, type: 'work', workPeriod: '2026/07' })
    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ type: 'work', stage: null, round: null, format: null, process: null, questions: [], workPeriod: '2026/07' })
  })

  it('changing type to interview clears work-only fields on save', () => {
    const created = createRecord(createEmptyWorkspace(), 'reviews', work, { createId: () => 'w1' })
    expect(created.ok).toBe(true)
    const result = updateRecord(created.workspace, 'reviews', 'w1', { ...created.record, type: 'interview', stage: 'HR screen' })
    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ type: 'interview', workPeriod: null, roleDescription: null, stage: 'HR screen' })
    expect(result.record.advice).toBe(work.advice) // shared fields are kept
  })

  it('a new review saved with leftover fields from the other type stores only its own type', () => {
    const mixed = { ...work, stage: 'Leftover', round: 2, questions: ['Q'], opportunityId: null }
    const created = createRecord(createEmptyWorkspace(), 'reviews', mixed, { createId: () => 'n1' })
    expect(created.ok).toBe(true)
    expect(created.record).toMatchObject({ type: 'work', stage: null, round: null, questions: [], workPeriod: work.workPeriod })
  })
})


describe('findDiscardedFields (type change warning)', () => {
  const labels = (input) => findDiscardedFields(input).map((f) => f.label)

  it('interview → work lists interview-only fields that contain data, in form order', () => {
    expect(labels({ ...interview, type: 'work' })).toEqual(['Related opportunity', 'Stage', 'Round', 'Format', 'Process', 'Questions'])
  })

  it('work → interview lists work-only fields that contain data', () => {
    expect(labels({ ...work, type: 'interview' })).toEqual(['Work period', 'Work experience'])
  })

  it('ignores empty values: blank strings, empty or blank-only arrays, null', () => {
    const emptyInterview = { ...base, type: 'work', stage: '   ', questions: ['', '  '], round: null, process: '' }
    expect(labels(emptyInterview)).toEqual([])
    expect(labels({ ...base, type: 'work', round: 2 })).toEqual(['Round'])
  })

  it('nothing is discarded when the type matches the data or no type is chosen', () => {
    expect(labels(interview)).toEqual([])
    expect(labels(work)).toEqual([])
    expect(labels({ ...interview, type: '' })).toEqual([])
  })

  it('agrees with what the data layer actually clears on save', () => {
    const input = { ...interview, type: 'work', opportunityId: null }
    const discarded = findDiscardedFields(input).map((f) => f.field)
    const created = createRecord(createEmptyWorkspace(), 'reviews', input, { createId: () => 'x' })
    expect(created.ok).toBe(true)
    for (const field of discarded) expect(created.record[field]).toEqual(field === 'questions' ? [] : null)
    expect(discarded).not.toContain('opportunityId') // was null, so not listed
  })
})
