import { describe, expect, it } from 'vitest'
import {
  DEFAULT_KNOWLEDGE_QUERY,
  countByCategory,
  filterKnowledge,
  hasActiveKnowledgeFilters,
  parseKnowledgeQuery,
  sortKnowledge,
  toKnowledgeSearchParams,
} from './knowledge.js'

const item = (id, overrides) => ({
  id,
  title: `Item ${id}`,
  category: 'article',
  source: null,
  author: null,
  summary: null,
  personalNotes: null,
  keyTakeaways: [],
  tags: [],
  relatedRoles: [],
  relatedSkills: [],
  readStatus: 'to_read',
  createdAt: `2026-12-0${id}T00:00:00.000Z`,
  updatedAt: `2026-12-0${id}T00:00:00.000Z`,
  ...overrides,
})

const LIST = [
  item('1', { title: 'How consulting teams work', source: 'Example Blog', relatedRoles: ['Consultant'], tags: ['consulting'] }),
  item('2', { title: 'Fintech landscape', category: 'industry_research', readStatus: 'reading', summary: 'Payments dominate growth' }),
  item('3', { title: 'SQL window functions', category: 'skill_note', readStatus: 'completed', relatedSkills: ['SQL'], tags: ['Data'], keyTakeaways: ['PARTITION BY resets the window'] }),
  item('4', { title: 'Career reflection', category: 'career_insight', personalNotes: 'Talk to alumni', author: 'J. Example', updatedAt: '2026-12-09T00:00:00.000Z' }),
]
const run = (query) => filterKnowledge(LIST, { ...DEFAULT_KNOWLEDGE_QUERY, ...query }).map((i) => i.id)

describe('parseKnowledgeQuery / toKnowledgeSearchParams', () => {
  it('reads valid params, ignores unknown enum values, and round-trips', () => {
    const query = parseKnowledgeQuery(new URLSearchParams('q=sql&category=skill_note&status=bogus&sort=title&tag=Data&role=%20'))
    expect(query).toEqual({ ...DEFAULT_KNOWLEDGE_QUERY, q: 'sql', category: 'skill_note', sort: 'title', tag: 'Data' })
    expect(toKnowledgeSearchParams(query).toString()).toBe('q=sql&category=skill_note&tag=Data&sort=title')
    expect(toKnowledgeSearchParams(DEFAULT_KNOWLEDGE_QUERY).toString()).toBe('')
  })

  it('hasActiveKnowledgeFilters ignores sort', () => {
    expect(hasActiveKnowledgeFilters({ ...DEFAULT_KNOWLEDGE_QUERY, sort: 'title' })).toBe(false)
    expect(hasActiveKnowledgeFilters({ ...DEFAULT_KNOWLEDGE_QUERY, skill: 'SQL' })).toBe(true)
  })
})

describe('filterKnowledge', () => {
  it('searches title, source, summary, notes, tags, takeaways, roles, skills, and author', () => {
    expect(run({ q: 'consulting' })).toEqual(['1'])
    expect(run({ q: 'example blog' })).toEqual(['1'])
    expect(run({ q: 'PAYMENTS' })).toEqual(['2'])
    expect(run({ q: 'alumni' })).toEqual(['4'])
    expect(run({ q: 'data' })).toEqual(['3'])
    expect(run({ q: 'partition' })).toEqual(['3'])
    expect(run({ q: 'consultant' })).toEqual(['1'])
    expect(run({ q: 'j. example' })).toEqual(['4'])
    expect(run({ q: 'sql window' })).toEqual(['3'])
    expect(run({ q: 'sql consulting' })).toEqual([])
  })

  it('filters by category, reading status, and exact role / skill / tag (case-insensitive)', () => {
    expect(run({ category: 'industry_research' })).toEqual(['2'])
    expect(run({ status: 'completed' })).toEqual(['3'])
    expect(run({ role: 'consultant' })).toEqual(['1'])
    expect(run({ skill: 'sql' })).toEqual(['3'])
    expect(run({ tag: 'data' })).toEqual(['3'])
    expect(run({ tag: 'dat' })).toEqual([])
  })
})

describe('sortKnowledge / countByCategory', () => {
  it('sorts by added, updated, or title', () => {
    expect(sortKnowledge(LIST, 'added').map((i) => i.id)).toEqual(['4', '3', '2', '1'])
    expect(sortKnowledge(LIST, 'updated')[0].id).toBe('4')
    expect(sortKnowledge(LIST, 'title').map((i) => i.id)).toEqual(['4', '2', '1', '3'])
    expect(LIST[0].id).toBe('1') // input not mutated
  })

  it('counts every category, including empty ones', () => {
    expect(countByCategory(LIST)).toEqual({ article: 1, industry_research: 1, role_knowledge: 0, skill_note: 1, career_insight: 1 })
  })
})
