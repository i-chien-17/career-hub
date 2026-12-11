import { afterEach, describe, expect, it } from 'vitest'
import { setActiveLocale } from '../i18n/index.js'
import { buildDemoWorkspace } from './demoData.js'
import { MARKDOWN_EXPORT_COLLECTIONS, escapeLineStart, markdownFileName, recordToMarkdown } from './markdownExport.js'

const NOW = new Date('2026-12-11T09:00:00.000Z')
const demo = (locale = 'en') => buildDemoWorkspace({ now: NOW, today: '2026-12-11', locale })

afterEach(() => setActiveLocale('en'))

describe('escapeLineStart (P8 decision ③: only line starts that would become structure)', () => {
  it.each([
    ['# Title', '\\# Title'],
    ['## Two', '\\## Two'],
    ['> quote', '\\> quote'],
    ['- item', '\\- item'],
    ['* item', '\\* item'],
    ['+ item', '\\+ item'],
    ['1. first', '1\\. first'],
    ['2) second', '2\\) second'],
    ['  - indented', '  \\- indented'],
  ])('escapes %j', (input, output) => expect(escapeLineStart(input)).toBe(output))

  it.each(['#tag', '-5 degrees', '2026 plan', 'C++ and C#', 'Use *bold* and _italics_', '1.5x faster', 'Plain text'])('leaves %j unchanged', (input) => {
    expect(escapeLineStart(input)).toBe(input)
  })
})

describe('recordToMarkdown', () => {
  it('exports exactly the four types (§4.8)', () => {
    expect(MARKDOWN_EXPORT_COLLECTIONS).toEqual(['knowledgeItems', 'internships', 'projects', 'coffeeChats'])
    expect(() => recordToMarkdown('reviews', {})).toThrow()
    expect(() => recordToMarkdown('contacts', {})).toThrow()
    expect(() => recordToMarkdown('opportunities', {})).toThrow()
  })

  it('knowledge article: title, labelled fields with option names, sections; empty fields left out', () => {
    const md = recordToMarkdown('knowledgeItems', {
      id: 'k1',
      title: 'Consulting 101',
      category: 'industry_research',
      readStatus: 'completed',
      url: 'https://example.com/a',
      source: '',
      author: null,
      relatedRoles: ['Analyst'],
      relatedSkills: [],
      summary: 'Line one\n\n- my own list\n**bold** stays',
      keyTakeaways: ['- starts with a dash', 'Second'],
      personalNotes: '',
      tags: ['consulting', 'case'],
      companyIds: ['co1'],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    })
    expect(md).toBe(
      [
        '# Consulting 101',
        '',
        '- **Category:** Industry Research',
        '- **Reading status:** Completed',
        '- **URL:** https://example.com/a',
        '- **Related roles:** Analyst',
        '- **Tags:** consulting, case',
        '',
        '## Summary',
        '',
        'Line one\n\n- my own list\n**bold** stays',
        '',
        '## Key takeaways',
        '',
        '- \\- starts with a dash\n- Second',
        '',
      ].join('\n'),
    )
    expect(md).not.toMatch(/co1|k1|2026-12-0[12]T/) // no linked ids or system fields
  })

  it('keeps multi-line text exactly as entered (no escaping, no trimming inside)', () => {
    const description = '# My heading\n> quoted\n1. step\n   indented  '
    const md = recordToMarkdown('internships', { company: 'Acme', position: 'Intern', description, responsibilities: [], tools: [], skills: [], tags: [] })
    expect(md).toContain(`## Description\n\n${description}\n`)
    expect(md.startsWith('# Acme · Intern\n')).toBe(true)
  })

  it('coffee chat: snapshot fields, questions with answers, notes, follow-ups as a task list; no linked records', () => {
    const ws = demo()
    const chat = ws.coffeeChats.find((c) => c.contactId && c.selectedQuestions.length && c.followUps.length)
    const md = recordToMarkdown('coffeeChats', chat)
    expect(md).toContain(`- **Meeting date:** ${chat.meetingDate}`)
    expect(md).toContain('## Questions and answers')
    const answered = chat.selectedQuestions.find((q) => q.answer)
    expect(md).toContain(answered.answer)
    expect(md).toMatch(/## Follow-ups\n\n- \[[ x]\] /)
    const contact = ws.contacts.find((c) => c.id === chat.contactId)
    if (contact.notes) expect(md).not.toContain(contact.notes)
    for (const id of [chat.id, chat.contactId, chat.companyId, ...chat.knowledgeIds]) expect(md).not.toContain(id)
  })

  it('every demo record of the four types exports in both languages without missing text keys', () => {
    for (const locale of ['en', 'zh-TW']) {
      setActiveLocale(locale)
      const ws = demo(locale)
      for (const collection of MARKDOWN_EXPORT_COLLECTIONS) {
        for (const record of ws[collection]) {
          const md = recordToMarkdown(collection, record)
          expect(md.startsWith('# ')).toBe(true)
          expect(md.endsWith('\n')).toBe(true)
          expect(md).not.toMatch(/markdownExport\.|fields\.|\{\w+\}/)
        }
      }
    }
  })

  it('labels follow the interface language; dates stay YYYY-MM-DD', () => {
    setActiveLocale('zh-TW')
    const md = recordToMarkdown('projects', { name: '資料視覺化', startDate: '2026-03-01', results: '完成', methods: [], tools: [], skills: [], tags: [] })
    expect(md).toContain('# 資料視覺化')
    expect(md).toContain('2026-03-01')
    expect(md).toMatch(/## 成果/)
  })

  it('uses the record type as the title when the title is empty (coffee chats keep their usual untitled name)', () => {
    expect(recordToMarkdown('knowledgeItems', { title: ' ', relatedRoles: [], relatedSkills: [], keyTakeaways: [], tags: [] }).startsWith('# Knowledge Article\n')).toBe(true)
    expect(recordToMarkdown('coffeeChats', { meetingDate: '2026-12-01', selectedQuestions: [], keyTakeaways: [], followUps: [] }).startsWith('# Coffee chat\n')).toBe(true)
  })
})

describe('markdownFileName', () => {
  it('keeps the title (Chinese too), removes characters not allowed in file names', () => {
    expect(markdownFileName('knowledgeItems', { title: 'A/B: test? <draft>' })).toBe('A B test draft.md')
    expect(markdownFileName('projects', { name: '資料視覺化專案' })).toBe('資料視覺化專案.md')
    expect(markdownFileName('internships', { company: 'Acme', position: 'Intern' })).toBe('Acme · Intern.md')
  })

  it('limits the name to 80 characters and falls back to the record type', () => {
    expect(markdownFileName('knowledgeItems', { title: 'x'.repeat(120) })).toBe(`${'x'.repeat(80)}.md`)
    expect(markdownFileName('knowledgeItems', { title: '  ...  ' })).toBe('Knowledge Article.md')
    expect(markdownFileName('coffeeChats', {})).toBe('Coffee chat.md')
  })
})
