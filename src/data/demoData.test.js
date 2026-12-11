import { describe, expect, it } from 'vitest'
import { addDays } from '../utils/date.js'
import { setActiveLocale } from '../i18n/index.js'
import { LOCALES } from '../i18n/locales.js'
import { buildDemoWorkspace, listDemoRecordKeys } from './demoData.js'
import { isEvaluationComplete } from './evaluation.js'
import { COLLECTIONS, RESOURCE_CATEGORIES, TERMINAL_STATUSES } from './schema.js'
import { normalizeUrl } from '../selectors/resources.js'
import { validateWorkspace } from './validators.js'

const NOW = new Date(2026, 11, 8, 10, 0) // local 2026-12-08 10:00
const TODAY = '2026-12-08'

describe('buildDemoWorkspace', () => {
  const demo = buildDemoWorkspace({ now: NOW, today: TODAY })

  it('produces a workspace that passes full validation (incl. references)', () => {
    const result = validateWorkspace(demo)
    expect(result.errors).toEqual([])
    expect(result.ok).toBe(true)
  })

  /**
   * V0.4 collections get Demo records in their feature phase (12_V0.4_P0_Inventory §9);
   * remove each one from this list when its Demo data is added.
   */
  const DEMO_PENDING = []

  it('has records in every collection (V0.4 collections: empty until their feature phase)', () => {
    for (const collection of COLLECTIONS) {
      if (DEMO_PENDING.includes(collection)) expect(demo[collection], collection).toEqual([])
      else expect(demo[collection].length, collection).toBeGreaterThan(0)
    }
  })

  it('resolves dates relative to the given day', () => {
    const lumen = demo.opportunities.find((o) => o.company === 'Lumen Data Co.')
    expect(lumen.deadline).toBe(addDays(TODAY, 5))
    const later = buildDemoWorkspace({ now: NOW, today: '2027-03-01' })
    expect(later.opportunities.find((o) => o.company === 'Lumen Data Co.').deadline).toBe('2027-03-06')
  })

  it('V0.4 taxonomy: linked articles and opportunities, one role text to convert, one company to suggest', () => {
    for (const locale of ['en', 'zh-TW']) {
      const ws = buildDemoWorkspace({ now: NOW, today: TODAY, locale })
      expect(ws.knowledgeItems.some((k) => k.industryIds.length && k.companyIds.length && k.roleIds.length), locale).toBe(true)
      expect(ws.opportunities.filter((o) => o.companyId && o.roleId).length, locale).toBeGreaterThanOrEqual(2)
      const roleNames = new Set(ws.roles.map((r) => r.name.toLowerCase()))
      // An article role text that is a Role already, and one that is not yet (FR-KT-14).
      const texts = ws.knowledgeItems.flatMap((k) => k.relatedRoles.map((name) => name.toLowerCase()))
      expect(texts.some((name) => roleNames.has(name)), locale).toBe(true)
      expect(texts.some((name) => !roleNames.has(name)), locale).toBe(true)
      // An opportunity whose company text matches a Company it is not linked to (D2 suggestion).
      const companyNames = new Set(ws.companies.map((c) => c.name.toLowerCase()))
      expect(ws.opportunities.some((o) => !o.companyId && companyNames.has(o.company.toLowerCase())), locale).toBe(true)
    }
  })

  it('V0.4 resources: every category, linked to industries, companies, and roles, no duplicate URLs', () => {
    for (const locale of ['en', 'zh-TW']) {
      const ws = buildDemoWorkspace({ now: NOW, today: TODAY, locale })
      expect(new Set(ws.resources.map((r) => r.category)), locale).toEqual(new Set(RESOURCE_CATEGORIES.map((c) => c.value)))
      for (const field of ['industryIds', 'companyIds', 'roleIds']) {
        expect(ws.resources.some((r) => r[field].length > 0), `${locale} ${field}`).toBe(true)
      }
      expect(ws.resources.every((r) => r.url.startsWith('https://example.com/')), locale).toBe(true)
      expect(new Set(ws.resources.map((r) => normalizeUrl(r.url))).size, locale).toBe(ws.resources.length)
    }
  })

  it('V0.4 contacts and coffee chats: a linked chat, an unlinked one, follow-ups, and an action from a chat', () => {
    for (const locale of ['en', 'zh-TW']) {
      const ws = buildDemoWorkspace({ now: NOW, today: TODAY, locale })
      const linked = ws.coffeeChats.filter((c) => c.contactId)
      expect(linked.length, locale).toBe(1)
      const [chat] = linked
      const contact = ws.contacts.find((c) => c.id === chat.contactId)
      // The snapshot on the chat matches the contact it is linked to.
      expect(chat.contactName, locale).toBe(contact.name)
      expect(chat.jobTitle, locale).toBe(contact.jobTitle)
      expect(chat.companyId && chat.roleId && chat.knowledgeIds.length && chat.generalNotes && chat.keyTakeaways.length, locale).toBeTruthy()
      expect(chat.followUps.map((f) => [f.sortOrder, f.done]), locale).toEqual([
        [0, true],
        [1, false],
        [2, false],
      ])
      expect(new Set(chat.followUps.map((f) => f.id)).size, locale).toBe(3)
      // An unlinked chat whose person is not a contact yet (FR-CM-10).
      expect(ws.coffeeChats.some((c) => !c.contactId && c.contactName && !ws.contacts.some((k) => k.name === c.contactName)), locale).toBe(true)
      expect(ws.roadmapActions.filter((a) => a.coffeeChatId === chat.id).length, locale).toBe(1)
    }
  })

  it('uses the local date of `now` when no `today` is given', () => {
    const lumen = buildDemoWorkspace({ now: NOW }).opportunities.find((o) => o.company === 'Lumen Data Co.')
    expect(lumen.deadline).toBe('2026-12-13')
  })

  it('keeps updatedAt >= createdAt and timestamps not after now', () => {
    for (const collection of COLLECTIONS) {
      for (const record of demo[collection]) {
        expect(record.updatedAt >= record.createdAt, `${collection} ${record.id}`).toBe(true)
        expect(Date.parse(record.updatedAt)).toBeLessThanOrEqual(NOW.getTime())
      }
    }
  })

  it('generates unique ids across the dataset', () => {
    const ids = COLLECTIONS.flatMap((c) => demo[c].map((r) => r.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('contains the scenarios later phases need', () => {
    const opps = demo.opportunities
    // manual deadline event duplicating an opportunity deadline (dedup case)
    expect(
      demo.calendarEvents.some((event) => {
        const opp = opps.find((o) => o.id === event.relatedOpportunityId)
        return event.type === 'deadline' && opp && opp.deadline === event.startDate
      }),
    ).toBe(true)
    // overdue but still open
    expect(opps.some((o) => o.deadline && o.deadline < TODAY && !TERMINAL_STATUSES.includes(o.status))).toBe(true)
    // terminal statuses, multi-day, cancelled, timed events, both review types
    expect(opps.some((o) => TERMINAL_STATUSES.includes(o.status))).toBe(true)
    expect(demo.calendarEvents.some((e) => e.endDate && e.endDate > e.startDate)).toBe(true)
    expect(demo.calendarEvents.some((e) => e.status === 'cancelled')).toBe(true)
    expect(demo.calendarEvents.some((e) => !e.allDay && e.startTime)).toBe(true)
    expect(new Set(demo.reviews.map((r) => r.type))).toEqual(new Set(['interview', 'work']))
  })

  it('contains the V0.2 scenarios', () => {
    const opps = demo.opportunities
    // complete evaluations carry evaluatedAt; partial ones do not
    expect(opps.filter(isEvaluationComplete).length).toBeGreaterThanOrEqual(3)
    expect(opps.some((o) => !isEvaluationComplete(o) && o.interestRating !== null)).toBe(true)
    for (const o of opps) expect(o.evaluatedAt !== null, o.company).toBe(isEvaluationComplete(o))
    // knowledge linked to both experience types
    expect(demo.knowledgeItems.some((k) => k.relatedInternshipIds.length > 0)).toBe(true)
    expect(demo.knowledgeItems.some((k) => k.relatedProjectIds.length > 0)).toBe(true)
    // enterprise events: registration deadline, multi-day, timed, cancelled, past
    const events = demo.enterpriseEvents
    expect(events.some((e) => e.registrationDeadline)).toBe(true)
    expect(events.some((e) => e.endDate && e.endDate > e.startDate)).toBe(true)
    expect(events.some((e) => !e.allDay && e.startTime)).toBe(true)
    expect(events.some((e) => e.status === 'cancelled')).toBe(true)
    expect(events.some((e) => e.startDate < TODAY)).toBe(true)
    // inbox: active and archived items; default weights
    expect(demo.inboxItems.some((i) => i.archivedAt)).toBe(true)
    expect(demo.inboxItems.some((i) => !i.archivedAt)).toBe(true)
    expect(demo.settings.opportunityEvaluationWeights.interest).toBe(25)
  })

  it('moved career fair and workshop items to Enterprise Events (D10)', () => {
    const titles = demo.calendarEvents.map((e) => e.title)
    expect(titles).not.toContain('Campus career fair')
    expect(titles).not.toContain('Resume writing workshop (2 days)')
    expect(demo.enterpriseEvents.map((e) => e.title)).toEqual(
      expect.arrayContaining(['Campus career fair', 'Resume writing workshop (2 days)']),
    )
  })

  it('uses only fictional example.com URLs', () => {
    const urls = JSON.stringify(demo).match(/https?:\/\/[^"]+/g) ?? []
    expect(urls.length).toBeGreaterThan(0)
    for (const url of urls) expect(new URL(url).hostname).toBe('example.com')
  })
})

describe('V0.4 F06 Demo: roadmap and weekly reviews', () => {
  it('has SMART details, a blocked action with a checklist sibling, and Monday weekly reviews', () => {
    for (const locale of ['en', 'zh-TW']) {
      const ws = buildDemoWorkspace({ now: NOW, today: TODAY, locale })
      expect(ws.roadmapGoals.some((g) => g.specific && g.measurable && g.achievable && g.relevant), locale).toBe(true)
      expect(ws.roadmapActions.filter((a) => a.status === 'blocked').length, locale).toBe(1)
      const withChecklist = ws.roadmapActions.find((a) => a.checklist.length > 0)
      expect(withChecklist.checklist.map((c) => [c.sortOrder, c.done]), locale).toEqual([[0, true], [1, false], [2, false]])
      expect(ws.roadmapActions.some((a) => a.priority && a.estimatedHours !== null && a.projectIds.length), locale).toBe(true)
      // Two reviews, on the Mondays of the last two weeks (2026-12-08 is a Tuesday).
      expect(ws.weeklyReviews.map((r) => r.weekStart).sort(), locale).toEqual(['2026-11-23', '2026-11-30'])
      // The completed action with a completion time falls in the last week.
      const done = ws.roadmapActions.filter((a) => a.completedAt)
      expect(done.length, locale).toBe(1)
    }
  })
})

describe('bilingual Demo (V0.3 P2)', () => {
  const build = (locale) => {
    let n = 0
    return buildDemoWorkspace({ now: NOW, today: TODAY, locale, createId: () => `id-${++n}` })
  }
  const en = build('en')
  const zh = build('zh-TW')
  const pack = LOCALES['zh-TW'].demo
  const keys = listDemoRecordKeys()

  it('zh-TW Demo passes full validation', () => {
    const result = validateWorkspace(zh)
    expect(result.errors).toEqual([])
    expect(result.ok).toBe(true)
  })

  it('defaults to the active language', () => {
    expect(buildDemoWorkspace({ now: NOW, today: TODAY }).opportunities[0].position).toBe('Data Analyst Intern')
    setActiveLocale('zh-TW')
    try {
      expect(buildDemoWorkspace({ now: NOW, today: TODAY }).opportunities[0].position).toBe('資料分析實習生')
    } finally {
      setActiveLocale('en')
    }
  })

  it('keeps the same records, ids, dates, statuses, ratings, and links in both languages', () => {
    for (const collection of COLLECTIONS) {
      expect(zh[collection].length, collection).toBe(en[collection].length)
      zh[collection].forEach((record, index) => {
        const base = en[collection][index]
        expect(Object.keys(record).sort(), `${collection} ${index}`).toEqual(Object.keys(base).sort())
        for (const [field, value] of Object.entries(base)) {
          if (field === 'selectedQuestions') {
            // Coffee Chat questions: same ids, built-in keys, order, and answered state; text differs.
            const shape = (items) => items.map(({ id, builtinKey, sortOrder, answer }) => ({ id, builtinKey, sortOrder, answered: answer !== null }))
            expect(shape(record[field]), `${collection}[${index}].${field}`).toEqual(shape(value))
            continue
          }
          if (field === 'followUps' || field === 'checklist' || (collection === 'interviewPreparations' && field === 'questions')) {
            // V0.4 follow-ups, checklists, and prep questions: same ids, order, done state, and drafted state; text differs.
            const shape = (items) => items.map(({ id, sortOrder, done, answerDraft }) => ({ id, sortOrder, done, drafted: answerDraft == null ? undefined : true }))
            expect(shape(record[field]), `${collection}[${index}].${field}`).toEqual(shape(value))
            continue
          }
          const isText = typeof value === 'string' || (Array.isArray(value) && value.every((v) => typeof v === 'string'))
          const isStructural = /(^id$|Id$|Ids$|Date$|At$|^date$|^status$|^type$|^category$|Rating$|^workMode$|^format$|^round$|^allDay$|Time$|Url$|^url$|^readStatus$|^publishStatus$)/.test(field)
          if (!isText || isStructural) {
            // Projects keep a free-text category; everything else in this list is structural.
            if (collection === 'projects' && field === 'category') continue
            expect(record[field], `${collection}[${index}].${field}`).toEqual(value)
          }
        }
      })
    }
    expect(zh.settings).toEqual(en.settings)
  })

  it('only overrides records and fields that exist, and applies every override', () => {
    for (const [key, fields] of Object.entries(pack.records)) {
      const collection = Object.keys(keys).find((c) => keys[c].includes(key))
      expect(collection, `unknown Demo record key ${key}`).toBeDefined()
      const record = zh[collection][keys[collection].indexOf(key)]
      for (const [field, value] of Object.entries(fields)) {
        expect(Object.hasOwn(record, field), `${key}.${field}`).toBe(true)
        if (field === 'selectedQuestions' || field === 'followUps' || field === 'checklist' || (collection === 'interviewPreparations' && field === 'questions')) {
          // Per-item overrides ({ itemKey: { text, answer } }): each one is applied to some question.
          for (const [itemKey, override] of Object.entries(value)) {
            const applied = record[field].some((item) => Object.entries(override).every(([k, v]) => item[k] === v))
            expect(applied, `${key}.${field}.${itemKey}`).toBe(true)
          }
          continue
        }
        expect(record[field], `${key}.${field}`).toEqual(value)
      }
    }
  })

  it('translates tags consistently and keeps unmapped tags', () => {
    const tags = new Set(COLLECTIONS.flatMap((c) => zh[c].flatMap((r) => r.tags ?? [])))
    expect(tags.has('資料')).toBe(true)
    expect(tags.has('data')).toBe(false)
    expect(tags.has('sql')).toBe(true) // not in the map: kept as written
    for (const english of Object.keys(pack.tags)) expect(tags.has(english), english).toBe(false)
  })

  it('mixes Taiwanese and international companies (外商 keep English names, 台商 use Chinese in zh-TW)', () => {
    const han = /[一-鿿]/
    const zhCompanies = zh.opportunities.map((o) => o.company)
    const taiwanese = zhCompanies.filter((name) => han.test(name))
    const international = zhCompanies.filter((name) => !han.test(name))
    expect(taiwanese.length).toBeGreaterThanOrEqual(3)
    expect(international.length).toBeGreaterThanOrEqual(3)
    expect(taiwanese).toEqual(expect.arrayContaining(['玉衡商業銀行', '澄峰半導體']))
    expect(international).toEqual(expect.arrayContaining(['Lumen Data Co.', 'Harborview Consulting']))
    // English Demo uses the English names of the same companies.
    expect(en.opportunities.every((o) => !han.test(o.company))).toBe(true)
    // International companies keep the same name in both languages.
    zh.opportunities.forEach((o, i) => {
      if (!han.test(o.company)) expect(o.company).toBe(en.opportunities[i].company)
    })
  })

  it('stays fictional: only example.com URLs', () => {
    const urls = JSON.stringify(zh).match(/https?:\/\/[^"]+/g) ?? []
    for (const url of urls) expect(new URL(url).hostname).toBe('example.com')
  })
})
