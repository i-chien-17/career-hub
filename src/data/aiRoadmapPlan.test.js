import { afterEach, describe, expect, it } from 'vitest'
import { setActiveLocale } from '../i18n/index.js'
import { PLAN_LIMITS, checkDraft, parseRoadmapPlan, planCounts, planToBatch, planToDraft } from './aiRoadmapPlan.js'

const action = (over = {}) => ({ title: 'Do it', description: null, dueDate: '2027-01-10', priority: 'high', estimatedHours: 4, ...over })
const milestone = (over = {}) => ({ title: 'Step', description: null, targetDate: '2027-01-31', actions: [action()], ...over })
const json = (data) => JSON.stringify(data)
const parse = (data) => parseRoadmapPlan(typeof data === 'string' ? data : json(data))
const codes = (result) => result.errors.map((e) => e.code)

afterEach(() => setActiveLocale('en'))

describe('parseRoadmapPlan: shape', () => {
  it('accepts a valid plan, also inside a ```json code block', () => {
    const data = { milestones: [milestone(), milestone({ title: 'Empty', actions: [] })] }
    const plain = parse(data)
    expect(plain.ok).toBe(true)
    expect(plain.plan.milestones[0]).toEqual({ title: 'Step', description: null, targetDate: '2027-01-31', actions: [action()] })
    expect(parse('```json\n' + json(data) + '\n```')).toEqual(plain)
  })

  it('rejects empty input, invalid JSON, and the wrong shape', () => {
    expect(codes(parse(''))).toEqual(['empty'])
    expect(codes(parse('{ nope'))).toEqual(['invalidJson'])
    expect(codes(parse('[]'))).toEqual(['shape'])
    expect(codes(parse({ plan: [] }))).toEqual(['shape'])
    expect(codes(parse({ milestones: {} }))).toEqual(['shape'])
  })

  it('needs at least one milestone, but a milestone may have no actions (empty or omitted)', () => {
    expect(codes(parse({ milestones: [] }))).toEqual(['noMilestones'])
    const result = parse({ milestones: [milestone({ actions: [] }), { title: 'No actions key' }] })
    expect(result.ok).toBe(true)
    expect(result.plan.milestones.map((m) => m.actions)).toEqual([[], []])
  })

  it('rejects actions that are not a list, and items that are not objects', () => {
    expect(codes(parse({ milestones: [milestone({ actions: 'x' })] }))).toEqual(['actionsArray'])
    expect(codes(parse({ milestones: ['x'] }))).toEqual(['notObject'])
    expect(codes(parse({ milestones: [milestone({ actions: [null] })] }))).toEqual(['notObject'])
  })
})

describe('parseRoadmapPlan: field types (§4.6.7 table)', () => {
  const withAction = (over) => parse({ milestones: [milestone({ actions: [action(over)] })] })

  it('requires a non-empty text title on milestones and actions', () => {
    expect(codes(parse({ milestones: [milestone({ title: '  ' })] }))).toEqual(['title'])
    expect(codes(withAction({ title: 5 }))).toEqual(['title'])
  })

  it('accepts text or null descriptions, and YYYY-MM-DD or null dates', () => {
    expect(withAction({ description: 'Notes', dueDate: null }).ok).toBe(true)
    expect(codes(withAction({ description: 3 }))).toEqual(['text'])
    expect(codes(withAction({ dueDate: '2027-02-30' }))).toEqual(['date'])
    expect(codes(parse({ milestones: [milestone({ targetDate: '31/01/2027' })] }))).toEqual(['date'])
  })

  it('accepts priority high | medium | low | null only', () => {
    for (const priority of ['high', 'medium', 'low', null]) expect(withAction({ priority }).ok).toBe(true)
    expect(codes(withAction({ priority: 'urgent' }))).toEqual(['priority'])
  })

  it('accepts estimatedHours 0, 4, null; rejects "4", 2.5, -1', () => {
    for (const estimatedHours of [0, 4, null]) expect(withAction({ estimatedHours }).ok).toBe(true)
    expect(codes(withAction({ estimatedHours: '4' }))).toEqual(['hoursString'])
    expect(codes(withAction({ estimatedHours: 2.5 }))).toEqual(['hours'])
    expect(codes(withAction({ estimatedHours: -1 }))).toEqual(['hours'])
  })

  it('says where each problem is (1-based), in the interface language', () => {
    const data = { milestones: [milestone(), milestone({ actions: [action(), action(), action({ dueDate: 'soon' })] })] }
    expect(parse(data).errors[0].message).toBe('Milestone 2, action 3: dueDate is not a valid date (YYYY-MM-DD or null).')
    const hours = { milestones: [milestone({ actions: [action(), action({ estimatedHours: '4' })] })] }
    expect(parse(hours).errors[0].message).toBe('Milestone 1, action 2: estimatedHours must be a whole number, not "4".')
    setActiveLocale('zh-TW')
    expect(parse(data).errors[0].message).toBe('第2個里程碑的第3個行動：dueDate不是有效日期（YYYY-MM-DD或null）。')
  })

  it('reports every problem at once and rejects the whole plan', () => {
    const result = parse({ milestones: [milestone({ title: '' }), milestone({ actions: [action({ priority: 'x', estimatedHours: 1.5 })] })] })
    expect(result.ok).toBe(false)
    expect(codes(result)).toEqual(['title', 'priority', 'hours'])
  })
})

describe('parseRoadmapPlan: ignored fields', () => {
  it('ignores status, ids, links, and unknown fields, and lists them', () => {
    const result = parse({
      goalId: 'g1',
      milestones: [milestone({ id: 'm1', status: 'completed', actions: [action({ status: 'completed', milestoneId: 'x', tags: [] })] })],
    })
    expect(result.ok).toBe(true)
    expect(result.ignored).toEqual({ top: ['goalId'], milestone: ['id', 'status'], action: ['status', 'milestoneId', 'tags'] })
    expect(Object.keys(result.plan.milestones[0])).toEqual(['title', 'description', 'targetDate', 'actions'])
    expect(Object.keys(result.plan.milestones[0].actions[0])).toEqual(['title', 'description', 'dueDate', 'priority', 'estimatedHours'])
  })
})

describe('parseRoadmapPlan: limits (10 milestones, 10 actions each, 100 in total)', () => {
  const actions = (n) => Array.from({ length: n }, (_, i) => action({ title: `A${i}` }))
  const milestones = (n, perMilestone = 0) => Array.from({ length: n }, (_, i) => milestone({ title: `M${i}`, actions: actions(perMilestone) }))

  it('accepts exactly the limits: 10 milestones × 10 actions = 100 actions', () => {
    expect(PLAN_LIMITS).toEqual({ milestones: 10, actionsPerMilestone: 10, actions: 100 })
    const result = parse({ milestones: milestones(10, 10) })
    expect(result.ok).toBe(true)
    expect(planCounts(result.plan)).toEqual({ milestones: 10, actions: 100 })
  })

  it('rejects 11 milestones', () => {
    const result = parse({ milestones: milestones(11) })
    expect(codes(result)).toEqual(['tooManyMilestones'])
    expect(result.errors[0].message).toMatch(/11 milestones; the limit is 10/)
  })

  it('rejects 11 actions in one milestone', () => {
    const result = parse({ milestones: [milestone({ actions: actions(11) })] })
    expect(codes(result)).toEqual(['tooManyActions'])
    expect(result.errors[0].message).toMatch(/^Milestone 1: has 11 actions/)
  })

  it('rejects more than 100 actions in total (with too many milestones too)', () => {
    const result = parse({ milestones: milestones(11, 10) })
    expect(codes(result)).toEqual(['tooManyMilestones', 'tooManyTotal'])
  })
})

describe('preview draft → checkDraft → planToBatch', () => {
  const plan = () => parse({ milestones: [milestone({ actions: [action(), action({ title: 'Second', estimatedHours: null, priority: null, dueDate: null })] })] }).plan

  it('turns the plan into string form values with unique keys, and back', () => {
    const draft = planToDraft(plan())
    expect(draft[0].actions[0]).toMatchObject({ title: 'Do it', estimatedHours: '4', priority: 'high', dueDate: '2027-01-10', description: '' })
    expect(draft[0].actions[1]).toMatchObject({ estimatedHours: '', priority: '', dueDate: '' })
    const keys = [draft[0].key, ...draft[0].actions.map((a) => a.key)]
    expect(new Set(keys).size).toBe(3)
    expect(checkDraft(draft)).toEqual({ ok: true, plan: plan() })
  })

  it('checks the edited preview again with field errors and limits', () => {
    const draft = planToDraft(plan())
    draft[0].title = ' '
    draft[0].actions[0].estimatedHours = '2.5'
    draft[0].actions[1].dueDate = '2027-13-01'
    const result = checkDraft(draft)
    expect(result.ok).toBe(false)
    expect(Object.keys(result.errors).sort()).toEqual(
      [`${draft[0].key}.title`, `${draft[0].actions[0].key}.estimatedHours`, `${draft[0].actions[1].key}.dueDate`].sort(),
    )
    expect(checkDraft([])).toMatchObject({ ok: false, general: ['The plan needs at least one milestone.'] })
  })

  it('builds one batch: milestones then their actions, always Not Started, no ids from the AI', () => {
    const batch = planToBatch('goal-1', plan())
    expect(batch).toHaveLength(3)
    expect(batch[0]).toEqual({
      key: 'm0',
      collection: 'roadmapMilestones',
      input: { goalId: 'goal-1', title: 'Step', description: null, targetDate: '2027-01-31', status: 'not_started' },
    })
    expect(batch[1]).toMatchObject({ collection: 'roadmapActions', parents: { milestoneId: 'm0' }, input: { title: 'Do it', status: 'not_started' } })
    expect(batch[2].input.status).toBe('not_started')
  })
})
