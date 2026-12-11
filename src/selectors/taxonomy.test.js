/**
 * Knowledge Taxonomy selectors (V0.4 F01: FR-KT-04, FR-KT-10, FR-KT-13, FR-KT-14; D2).
 */
import { describe, expect, it } from 'vitest'
import { buildDemoWorkspace } from '../data/demoData.js'
import { createEmptyWorkspace } from '../data/schema.js'
import { createRecord, deleteRecord } from '../data/workspaceOps.js'
import {
  DEFAULT_TAXONOMY_QUERY,
  countArticleLinks,
  entityOptions,
  filterTaxonomy,
  findSameName,
  hasActiveTaxonomyFilters,
  nameKey,
  parseTaxonomyQuery,
  recordsByIds,
  relatedRoleActions,
  reverseLinks,
  sortTaxonomy,
  suggestEntityFor,
  taxonomyHref,
  toTaxonomySearchParams,
} from './taxonomy.js'

const T = new Date('2026-12-11T01:00:00.000Z')
let n = 0
const createId = () => `t-${++n}`

function add(ws, collection, input, now = T) {
  const result = createRecord(ws, collection, input, { now, createId })
  expect(result.errors ?? []).toEqual([])
  return [result.workspace, result.record]
}

function sample() {
  let ws = createEmptyWorkspace()
  let fintech, banking, acme, analyst, article, opp, chat
  ;[ws, fintech] = add(ws, 'industries', { name: 'Fintech', description: 'Payments', tags: ['finance'] })
  ;[ws, banking] = add(ws, 'industries', { name: 'banking', tags: ['finance', 'retail'] }, new Date('2026-12-12T00:00:00Z'))
  ;[ws, acme] = add(ws, 'companies', { name: 'Acme Bank', website: 'https://example.com' })
  ;[ws, analyst] = add(ws, 'roles', { name: 'Data Analyst' })
  ;[ws, article] = add(ws, 'knowledgeItems', {
    title: 'Fintech notes',
    category: 'article',
    industryIds: [fintech.id],
    companyIds: [acme.id],
    roleIds: [analyst.id],
    relatedRoles: ['data analyst', 'Product Manager'],
  })
  ;[ws, opp] = add(ws, 'opportunities', { company: 'Acme Bank', position: 'Analyst', category: 'internship', companyId: acme.id })
  ;[ws, chat] = add(ws, 'coffeeChats', { meetingDate: '2026-12-20', companyId: acme.id, roleId: analyst.id })
  return { ws, fintech, banking, acme, analyst, article, opp, chat }
}

describe('names (FR-KT-10)', () => {
  it('match ignoring case and surrounding spaces, excluding the record itself', () => {
    const { ws, fintech } = sample()
    expect(nameKey('  FinTech ')).toBe('fintech')
    expect(findSameName(ws, 'industries', ' FINTECH ').map((r) => r.id)).toEqual([fintech.id])
    expect(findSameName(ws, 'industries', 'Fintech', fintech.id)).toEqual([])
    expect(findSameName(ws, 'industries', '   ')).toEqual([])
    expect(findSameName(ws, 'companies', 'Fintech')).toEqual([]) // per collection
  })

  it('a duplicate name is only a hint: the data layer still saves it', () => {
    const { ws } = sample()
    expect(createRecord(ws, 'industries', { name: 'fintech' }, { now: T, createId }).ok).toBe(true)
  })
})

describe('list page (FR-KT-04)', () => {
  it('searches name, description, and tags; filters by tag; sorts', () => {
    const { ws, fintech, banking } = sample()
    expect(filterTaxonomy(ws.industries, { ...DEFAULT_TAXONOMY_QUERY, q: 'pay' }).map((r) => r.id)).toEqual([fintech.id])
    expect(filterTaxonomy(ws.industries, { ...DEFAULT_TAXONOMY_QUERY, q: 'retail' }).map((r) => r.id)).toEqual([banking.id])
    expect(filterTaxonomy(ws.industries, { ...DEFAULT_TAXONOMY_QUERY, tag: 'FINANCE' })).toHaveLength(2)
    expect(sortTaxonomy(ws.industries, 'name').map((r) => r.name)).toEqual(['banking', 'Fintech'])
    expect(sortTaxonomy(ws.industries, 'added').map((r) => r.name)).toEqual(['banking', 'Fintech'])
  })

  it('URL query round-trips and ignores unknown sorts', () => {
    const query = { q: 'bank', tag: 'finance', sort: 'added' }
    expect(parseTaxonomyQuery(toTaxonomySearchParams(query))).toEqual(query)
    expect(parseTaxonomyQuery(new URLSearchParams('sort=nope'))).toEqual(DEFAULT_TAXONOMY_QUERY)
    expect(toTaxonomySearchParams(DEFAULT_TAXONOMY_QUERY).toString()).toBe('')
    expect(hasActiveTaxonomyFilters(DEFAULT_TAXONOMY_QUERY)).toBe(false)
    expect(hasActiveTaxonomyFilters({ ...DEFAULT_TAXONOMY_QUERY, tag: 'x' })).toBe(true)
  })

  it('counts linked articles per entity', () => {
    const { ws, fintech, banking } = sample()
    const counts = countArticleLinks(ws, 'industries')
    expect(counts.get(fintech.id)).toBe(1)
    expect(counts.get(banking.id)).toBeUndefined()
  })
})

describe('pickers', () => {
  it('options are sorted by name and can exclude selected ids; missing ids are skipped', () => {
    const { ws, fintech, banking } = sample()
    expect(entityOptions(ws, 'industries').map((o) => o.label)).toEqual(['banking', 'Fintech'])
    expect(entityOptions(ws, 'industries', { exclude: [banking.id] }).map((o) => o.value)).toEqual([fintech.id])
    expect(recordsByIds(ws, 'industries', ['gone', fintech.id]).map((r) => r.id)).toEqual([fintech.id])
  })
})

describe('reverse links (FR-KT-13)', () => {
  it('groups every record linking to an entity, in display order', () => {
    const { ws, acme, article, opp, chat } = sample()
    const groups = reverseLinks(ws, 'companies', acme.id)
    expect(groups.map((g) => g.collection)).toEqual(['knowledgeItems', 'opportunities', 'contacts', 'coffeeChats', 'resources'])
    const ids = Object.fromEntries(groups.map((g) => [g.collection, g.records.map((r) => r.id)]))
    expect(ids).toEqual({ knowledgeItems: [article.id], opportunities: [opp.id], contacts: [], coffeeChats: [chat.id], resources: [] })
  })

  it('industries are linked from articles and resources only', () => {
    const { ws, fintech } = sample()
    expect(reverseLinks(ws, 'industries', fintech.id).map((g) => g.collection)).toEqual(['knowledgeItems', 'resources'])
  })

  it('after deleting the entity, no record links to it any more (FR-KT-11)', () => {
    const { ws, acme, article, opp } = sample()
    const result = deleteRecord(ws, 'companies', acme.id)
    expect(result.deleted).toEqual([])
    expect(result.workspace.knowledgeItems.find((k) => k.id === article.id).companyIds).toEqual([])
    expect(result.workspace.opportunities.find((o) => o.id === opp.id)).toMatchObject({ companyId: null, company: 'Acme Bank' })
  })
})

describe('related-role text → Role (FR-KT-14)', () => {
  it('linked, link-existing, or create — nothing converted automatically', () => {
    let { ws, article, analyst } = sample()
    expect(relatedRoleActions(ws, article)).toEqual([
      { name: 'data analyst', status: 'linked', role: analyst },
      { name: 'Product Manager', status: 'create' },
    ])
    let pm
    ;[ws, pm] = add(ws, 'roles', { name: 'product manager' })
    expect(relatedRoleActions(ws, article)[1]).toEqual({ name: 'Product Manager', status: 'link', role: pm })
    expect(article.relatedRoles).toEqual(['data analyst', 'Product Manager']) // text kept
  })
})

describe('opportunity link suggestion (D2)', () => {
  it('suggests an existing entity with the same name only when nothing is linked', () => {
    const { ws, acme, analyst } = sample()
    expect(suggestEntityFor(ws, 'companies', ' acme bank', '')).toEqual(acme)
    expect(suggestEntityFor(ws, 'companies', 'Acme Bank', acme.id)).toBeNull()
    expect(suggestEntityFor(ws, 'roles', 'Data Analyst', '')).toEqual(analyst)
    expect(suggestEntityFor(ws, 'roles', 'Unknown', '')).toBeNull()
  })

  it('works on the Demo data in both languages', () => {
    for (const locale of ['en', 'zh-TW']) {
      const demo = buildDemoWorkspace({ now: T, locale })
      const suggested = demo.opportunities.filter((o) => suggestEntityFor(demo, 'companies', o.company, o.companyId))
      expect(suggested.length, locale).toBeGreaterThan(0)
    }
  })
})

describe('routes', () => {
  it('entity pages live under /knowledge', () => {
    expect(taxonomyHref('roles', 'x')).toBe('/knowledge/roles/x')
  })
})
