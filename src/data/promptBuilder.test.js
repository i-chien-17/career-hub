import { afterEach, describe, expect, it } from 'vitest'
import { PROMPT_TEMPLATES, templatesFor } from '../config/promptTemplates.js'
import { setActiveLocale, t } from '../i18n/index.js'
import { buildDemoWorkspace } from './demoData.js'
import { appendText, buildPromptText, defaultSelection, fieldLines, joinBlocks, selectionKey, templateSections } from './promptBuilder.js'

const NOW = new Date('2026-12-11T09:00:00.000Z')
const TODAY = '2026-12-11'
const demo = () => buildDemoWorkspace({ now: NOW, today: TODAY, locale: 'en' })

afterEach(() => setActiveLocale('en'))

/** A workspace record that the template reads, plus its collection. */
function sample(ws, templateId) {
  switch (templateId) {
    case 'roadmapPlanning':
      return { collection: 'roadmapGoals', record: ws.roadmapGoals.find((g) => ws.roadmapMilestones.some((m) => m.goalId === g.id)) }
    case 'coffeeChatSummary':
      return { collection: 'coffeeChats', record: ws.coffeeChats.find((c) => c.status === 'completed') ?? ws.coffeeChats[0] }
    case 'interviewPreparation':
      return { collection: 'interviewPreparations', record: ws.interviewPreparations[0] }
    case 'resumeWriting':
      return { collection: 'internships', record: ws.internships[0] }
    default:
      return { collection: 'inboxItems', record: {} }
  }
}

describe('helpers', () => {
  it('fieldLines lists non-empty fields with their labels', () => {
    expect(fieldLines('internships', { company: 'Acme', position: ' ', tools: ['Figma', 'SQL'], skills: [] }, ['company', 'position', 'tools', 'skills'])).toBe(
      'Company: Acme\nTools: Figma; SQL',
    )
    expect(joinBlocks(['a', '', '  ', 'b'])).toBe('a\n\nb')
  })

  it('selectionKey ignores order', () => {
    expect(selectionKey(['b', 'a'])).toBe(selectionKey(['a', 'b']))
  })
})

describe('appendText (FR-AI-08: append only, never replace)', () => {
  it('keeps the original exactly as a prefix and adds the result after it', () => {
    const original = 'Line one\n  indented  \n'
    const next = appendText(original, '\n  AI result  \n')
    expect(next.startsWith(original)).toBe(true)
    expect(next).toBe(`${original}\n\nAI result`)
  })

  it('an empty field takes the result; an empty result changes nothing', () => {
    expect(appendText('', ' AI ')).toBe('AI')
    expect(appendText(null, 'AI')).toBe('AI')
    expect(appendText('   ', 'AI')).toBe('AI')
    expect(appendText('Keep', '   ')).toBe('Keep')
  })
})

describe('templates (§4.7.3, FR-AI-09/10/11)', () => {
  it('has the five initial templates, each offered on its module', () => {
    expect(Object.keys(PROMPT_TEMPLATES)).toEqual(['roadmapPlanning', 'coffeeChatSummary', 'interviewPreparation', 'resumeWriting', 'inboxAnalysis'])
    expect(templatesFor('roadmapGoals').map((x) => x.id)).toEqual(['roadmapPlanning'])
    expect(templatesFor('internships').map((x) => x.id)).toEqual(['resumeWriting'])
    expect(templatesFor('projects').map((x) => x.id)).toEqual(['resumeWriting'])
    expect(templatesFor('opportunities')).toEqual([])
  })

  it('every template has a name, description and button in both languages, and forbids made-up facts', () => {
    for (const template of Object.values(PROMPT_TEMPLATES)) {
      for (const locale of ['en', 'zh-TW']) {
        setActiveLocale(locale)
        for (const key of ['name', 'description', 'button', 'task']) expect(t(`prompts.${template.id}.${key}`)).not.toMatch(/^prompts\./)
      }
      expect(template.commonRules).toContain('prompts.common.noFabrication')
    }
  })

  it('sections may read several collections (FR-AI-10)', () => {
    const multi = Object.values(PROMPT_TEMPLATES).flatMap((x) => x.sections).filter((s) => s.collections.length > 1)
    expect(multi.map((s) => s.key)).toEqual(expect.arrayContaining(['existingPlan', 'role', 'linkedExperience', 'experience']))
  })

  it.each(Object.keys(PROMPT_TEMPLATES))('%s builds a full prompt from demo data in both languages', (templateId) => {
    const ws = demo()
    const template = PROMPT_TEMPLATES[templateId]
    const { collection, record } = sample(ws, templateId)
    for (const locale of ['en', 'zh-TW']) {
      setActiveLocale(locale)
      const sections = templateSections(template, ws, record, collection)
      const selected = defaultSelection(sections)
      const prompt = buildPromptText(template, sections, selected, { today: TODAY })
      expect(prompt).toContain(t('prompts.common.noFabrication'))
      expect(prompt).toContain(t(`prompts.${templateId}.task`))
      expect(prompt).not.toMatch(/prompts\.\w+/) // no missing keys
      expect(prompt).not.toMatch(/\{\w+\}/) // no unfilled placeholders
      for (const section of sections.filter((s) => selected.includes(s.key))) expect(prompt).toContain(`## ${section.label}`)
    }
  })

  it('only ticked sections go into the prompt; locked sections always do; empty ones never', () => {
    const ws = demo()
    const template = PROMPT_TEMPLATES.roadmapPlanning
    const { record } = sample(ws, 'roadmapPlanning')
    const sections = templateSections(template, ws, record, 'roadmapGoals')
    const goal = sections.find((s) => s.key === 'goal')
    expect(goal).toMatchObject({ locked: true, available: true })
    const prompt = buildPromptText(template, sections, [], { today: TODAY })
    expect(prompt).toContain('## Goal')
    expect(prompt).not.toContain('## Existing milestones and actions')
    expect(prompt).toContain(`Today is ${TODAY}`)
    expect(prompt).toContain('At most 10 milestones, at most 10 actions per milestone, and at most 100 actions in total.')
    expect(prompt).toContain('"milestones"')

    const empty = templateSections(template, ws, { ...record, specific: null, measurable: null, achievable: null, relevant: null }, 'roadmapGoals')
    expect(empty.find((s) => s.key === 'smart').available).toBe(false)
    expect(defaultSelection(empty)).not.toContain('smart')
  })

  it('third-party and optional sections are off by default (coffee chat contact name)', () => {
    const ws = demo()
    const { record } = sample(ws, 'coffeeChatSummary')
    const sections = templateSections(PROMPT_TEMPLATES.coffeeChatSummary, ws, { ...record, contactName: 'Jamie Lin' }, 'coffeeChats')
    expect(PROMPT_TEMPLATES.coffeeChatSummary.thirdParty).toBe(true)
    expect(sections.find((s) => s.key === 'contactName').available).toBe(true)
    expect(defaultSelection(sections)).not.toContain('contactName')
    expect(buildPromptText(PROMPT_TEMPLATES.coffeeChatSummary, sections, defaultSelection(sections))).not.toContain('Jamie Lin')
  })

  it('resume writing reads the record of the collection it was opened from', () => {
    const ws = demo()
    const project = ws.projects[0]
    const sections = templateSections(PROMPT_TEMPLATES.resumeWriting, ws, project, 'projects')
    expect(sections.find((s) => s.key === 'experience').text).toContain(project.name)
    expect(PROMPT_TEMPLATES.resumeWriting.result.fields('projects')).toEqual(['contribution', 'results', 'reflection'])
    expect(PROMPT_TEMPLATES.resumeWriting.result.fields('internships')).toEqual(['description', 'outcomes', 'reflection'])
  })

  it('prompts are written in the interface language', () => {
    const ws = demo()
    const { record } = sample(ws, 'inboxAnalysis')
    setActiveLocale('zh-TW')
    const sections = templateSections(PROMPT_TEMPLATES.inboxAnalysis, ws, record, 'inboxItems')
    const prompt = buildPromptText(PROMPT_TEMPLATES.inboxAnalysis, sections, defaultSelection(sections))
    expect(prompt).toContain('請以繁體中文（台灣）撰寫。')
  })
})
