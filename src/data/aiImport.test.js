import { afterEach, describe, expect, it } from 'vitest'
import { setActiveLocale } from '../i18n/index.js'
import { FIELD_DEFINITIONS } from './schema.js'
import {
  IMPORT_TYPES,
  IMPORT_TYPE_KEYS,
  buildPrompt,
  importTypeForInboxItem,
  jsonTemplate,
  missingRequired,
  parseAiImport,
  promptSourceKey,
  stripCodeFence,
} from './aiImport.js'
import { createEmptyWorkspace } from './schema.js'
import { createRecord } from './workspaceOps.js'

afterEach(() => setActiveLocale('en'))

const json = (value) => JSON.stringify(value)
const codes = (result) => result.errors.map((e) => `${e.field ?? '-'}:${e.code}`)

describe('import types', () => {
  it('only lists fields that exist in the schema (no new fields, D15)', () => {
    for (const [collection, config] of Object.entries(IMPORT_TYPES)) {
      for (const field of config.fields) expect(FIELD_DEFINITIONS[collection][field], `${collection}.${field}`).toBeDefined()
      expect(config.fields).toContain(config.urlField)
    }
  })

  it('leaves user-state fields to the user', () => {
    expect(IMPORT_TYPES.opportunities.fields).not.toContain('status')
    expect(IMPORT_TYPES.opportunities.fields).not.toContain('interestRating')
    expect(IMPORT_TYPES.enterpriseEvents.fields).not.toContain('status')
    expect(IMPORT_TYPES.knowledgeItems.fields).not.toContain('readStatus')
    expect(IMPORT_TYPES.knowledgeItems.fields).not.toContain('personalNotes')
  })
})

describe('buildPrompt', () => {
  it.each(IMPORT_TYPE_KEYS)('%s: lists every field, rules, template and the source', (collection) => {
    const prompt = buildPrompt(collection, { url: 'https://example.com/post', text: 'Some page text' })
    for (const field of IMPORT_TYPES[collection].fields) expect(prompt).toContain(`- ${field} (`)
    expect(prompt).toContain('YYYY-MM-DD')
    expect(prompt).toContain('Do not guess')
    expect(prompt).toContain('Return only the JSON object')
    expect(prompt).toContain(jsonTemplate(collection))
    expect(prompt).toContain('URL: https://example.com/post')
    expect(prompt).toContain('"""\nSome page text\n"""')
    expect(prompt).not.toMatch(/\{\w+\}/) // no unfilled placeholders
  })

  it('lists allowed enum codes with labels and marks required fields', () => {
    const prompt = buildPrompt('opportunities', { url: 'https://example.com' })
    expect(prompt).toContain('- category (one of: internship (Internship), full_time (Full-time)')
    expect(prompt).toContain('- company (text, required): Company')
    expect(prompt).toContain('- deadline (date YYYY-MM-DD): ')
    expect(prompt).toContain('If you cannot open it') // URL only: ask for the text instead of guessing
  })

  it('events explain when to leave times empty', () => {
    expect(buildPrompt('enterpriseEvents', { text: 'x' })).toContain('startTime and endTime null')
    expect(buildPrompt('knowledgeItems', { text: 'x' })).not.toContain('startTime')
    expect(buildPrompt('opportunities', { text: 'x' })).not.toContain('HH:MM')
    expect(buildPrompt('enterpriseEvents', { text: 'x' })).toContain('Times must be HH:MM')
  })

  it('is written in the interface language; field keys and codes stay as they are', () => {
    setActiveLocale('zh-TW')
    const prompt = buildPrompt('opportunities', { text: '職缺內容' })
    expect(prompt).toContain('請只回覆一個JSON物件')
    expect(prompt).toContain('- company (文字，必填): 公司')
    expect(prompt).toContain('internship (實習)')
    expect(prompt).toContain('不要推測')
  })
})

describe('parseAiImport', () => {
  const opportunity = { company: 'Northwind', position: 'Data Intern', category: 'internship', deadline: '2026-12-31', tags: ['SQL'] }

  it('accepts a valid object and returns only importable fields', () => {
    const result = parseAiImport('opportunities', json({ ...opportunity, status: 'applied', salary: '30k', interestRating: 5 }))
    expect(result.ok).toBe(true)
    expect(result.values).toMatchObject({ company: 'Northwind', category: 'internship', deadline: '2026-12-31', tags: ['SQL'], workMode: 'unknown' })
    expect(Object.keys(result.values).sort()).toEqual([...IMPORT_TYPES.opportunities.fields].sort())
    expect(result.ignored).toEqual(['status', 'salary', 'interestRating'])
  })

  it('accepts a ```json code fence', () => {
    expect(stripCodeFence('```json\n{"a":1}\n```')).toBe('{"a":1}')
    expect(stripCodeFence('```\n{"a":1}```')).toBe('{"a":1}')
    expect(parseAiImport('opportunities', '```json\n' + json(opportunity) + '\n```').ok).toBe(true)
  })

  it('rejects invalid JSON, lists, and non-objects', () => {
    expect(codes(parseAiImport('opportunities', ''))).toEqual(['-:empty'])
    expect(codes(parseAiImport('opportunities', '{ company: "x" }'))).toEqual(['-:invalidJson'])
    expect(codes(parseAiImport('opportunities', json([opportunity])))).toEqual(['-:oneAtATime'])
    expect(codes(parseAiImport('opportunities', '"text"'))).toEqual(['-:notObject'])
    expect(codes(parseAiImport('opportunities', 'null'))).toEqual(['-:notObject'])
  })

  it('rejects the whole record for a bad enum, date, time, URL, or list, naming each field', () => {
    const result = parseAiImport(
      'opportunities',
      json({ ...opportunity, category: 'intern', deadline: '2026/12/31', jobUrl: 'javascript:alert(1)', tags: 'SQL', workMode: 'Remote' }),
    )
    expect(result.ok).toBe(false)
    expect(codes(result).sort()).toEqual(['category:unsupportedValue', 'deadline:invalidDate', 'jobUrl:invalidUrl', 'tags:mustBeTextList', 'workMode:unsupportedValue'])
    expect(result.errors.find((e) => e.field === 'category').allowed).toEqual(['internship', 'full_time', 'part_time', 'program', 'other'])
    expect(result.errors.find((e) => e.field === 'deadline').message).toBe('Deadline must be a valid date (YYYY-MM-DD).')
    expect(codes(parseAiImport('enterpriseEvents', json({ title: 'Fair', type: 'career_fair', startDate: '2026-02-30' })))).toEqual(['startDate:invalidDate'])
    expect(codes(parseAiImport('enterpriseEvents', json({ title: 'Fair', type: 'career_fair', startDate: '2026-03-01', startTime: '2pm' })))).toEqual(['startTime:invalidTime'])
    expect(codes(parseAiImport('knowledgeItems', json({ title: 'A', category: 'article', author: 42 })))).toEqual(['author:mustBeText'])
  })

  it('rejects cross-field problems (end before start)', () => {
    const result = parseAiImport('enterpriseEvents', json({ title: 'Fair', type: 'career_fair', startDate: '2026-03-02', endDate: '2026-03-01' }))
    expect(codes(result)).toEqual(['endDate:endDateBeforeStart'])
  })

  it('lets missing required fields through to the preview form', () => {
    const result = parseAiImport('opportunities', json({ company: 'Northwind', category: null }))
    expect(result.ok).toBe(true)
    expect(missingRequired('opportunities', result.values)).toEqual(['position', 'category'])
  })

  it('keeps the URL the user entered in the type’s source field', () => {
    const result = parseAiImport('opportunities', json({ ...opportunity, sourceUrl: 'https://ai-guess.example' }), { sourceUrl: ' https://jobs.example.com/1 ' })
    expect(result.values.sourceUrl).toBe('https://jobs.example.com/1')
    expect(parseAiImport('knowledgeItems', json({ title: 'A', category: 'article' }), { sourceUrl: 'https://blog.example/a' }).values.url).toBe(
      'https://blog.example/a',
    )
  })

  it('events: all-day unless a start time is given', () => {
    const base = { title: 'Fair', type: 'career_fair', startDate: '2026-03-01' }
    expect(parseAiImport('enterpriseEvents', json(base)).values).toMatchObject({ allDay: true, startTime: null })
    expect(parseAiImport('enterpriseEvents', json({ ...base, startTime: '14:00', endTime: '16:00' })).values).toMatchObject({
      allDay: false,
      startTime: '14:00',
      endTime: '16:00',
    })
    expect(parseAiImport('enterpriseEvents', json({ ...base, allDay: false })).ignored).toEqual(['allDay'])
  })

  it('values create a valid record, and nothing is written by parsing itself', () => {
    const workspace = createEmptyWorkspace()
    const before = JSON.stringify(workspace)
    const result = parseAiImport('knowledgeItems', json({ title: 'Guide', category: 'article', keyTakeaways: ['One', 'Two'] }))
    expect(JSON.stringify(workspace)).toBe(before)
    const created = createRecord(workspace, 'knowledgeItems', result.values)
    expect(created.ok).toBe(true)
    expect(created.workspace.knowledgeItems).toHaveLength(1)
    expect(created.record).toMatchObject({ readStatus: 'to_read', keyTakeaways: ['One', 'Two'] })
  })
})

describe('starting from a Career Inbox item (P7)', () => {
  it('suggests Knowledge for resources and Opportunity otherwise', () => {
    expect(importTypeForInboxItem({ type: 'resource' })).toBe('knowledgeItems')
    for (const type of ['idea', 'question', 'goal', 'other']) expect(importTypeForInboxItem({ type })).toBe('opportunities')
  })

  it('a prompt from the item carries its link and text', () => {
    const item = { url: 'https://jobs.example.com/9', content: 'Northwind data internship, apply by March' }
    const prompt = buildPrompt('opportunities', { url: item.url, text: item.content })
    expect(prompt).toContain('URL: https://jobs.example.com/9')
    expect(prompt).toContain(item.content)
  })

  it('the prompt key changes with type or source, not with surrounding spaces', () => {
    const key = promptSourceKey({ type: 'opportunities', url: 'https://a.example', text: 'x' })
    expect(promptSourceKey({ type: 'opportunities', url: ' https://a.example ', text: 'x ' })).toBe(key)
    expect(promptSourceKey({ type: 'knowledgeItems', url: 'https://a.example', text: 'x' })).not.toBe(key)
    expect(promptSourceKey({ type: 'opportunities', url: 'https://a.example', text: 'y' })).not.toBe(key)
  })
})
