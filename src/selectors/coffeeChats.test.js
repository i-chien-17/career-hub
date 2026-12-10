import { afterEach, describe, expect, it } from 'vitest'
import { BUILTIN_QUESTIONS } from '../config/coffeeChatQuestions.js'
import { setActiveLocale } from '../i18n/index.js'
import {
  addEntries,
  answeredCount,
  applyEntryEdits,
  chatOnlyEntry,
  chatQuestions,
  chatTitle,
  filterBankQuestions,
  filterChats,
  groupByTopic,
  isInChat,
  listBankQuestions,
  moveEntry,
  parseBankQuery,
  parseChatQuery,
  removeEntry,
  sortChats,
  toSelectedEntry,
} from './coffeeChats.js'

afterEach(() => setActiveLocale('en'))

const entry = (id, sortOrder, extra = {}) => ({ id, builtinKey: null, text: `Q ${id}`, answer: null, sortOrder, ...extra })
const chat = (id, extra = {}) => ({
  id,
  contactName: null,
  company: null,
  jobTitle: null,
  meetingDate: '2026-12-10',
  meetingTime: null,
  status: 'planned',
  reflection: null,
  followUpActions: null,
  selectedQuestions: [],
  createdAt: '2026-12-01T00:00:00.000Z',
  ...extra,
})
let n = 0
const seqId = () => `new${++n}`

describe('chat list', () => {
  it('parses the URL query, ignoring unknown statuses', () => {
    expect(parseChatQuery(new URLSearchParams('q=mei&status=completed'))).toEqual({ q: 'mei', status: 'completed' })
    expect(parseChatQuery(new URLSearchParams('status=nope'))).toEqual({ q: '', status: '' })
  })

  it('searches people, notes, questions as displayed, and answers', () => {
    const chats = [
      chat('a', { contactName: 'Mei Lin', company: 'Harborview' }),
      chat('b', { reflection: 'Great pace', followUpActions: 'Send thanks' }),
      chat('c', { selectedQuestions: [entry('q', 0, { builtinKey: 'role.success', text: 'old snapshot', answer: 'Quarterly OKRs' })] }),
    ]
    const ids = (q, status = '') => filterChats(chats, { q, status }).map((c) => c.id)
    expect(ids('mei harbor')).toEqual(['a'])
    expect(ids('thanks')).toEqual(['b'])
    expect(ids('okrs')).toEqual(['c'])
    expect(ids('success measured')).toEqual(['c']) // built-in text in the current language
    expect(ids('snapshot')).toEqual([]) // the snapshot is only a fallback
    expect(ids('', 'completed')).toEqual([])
  })

  it('sorts by meeting date and time, latest first', () => {
    const chats = [
      chat('old', { meetingDate: '2026-11-01' }),
      chat('noon', { meetingDate: '2026-12-10', meetingTime: '12:00' }),
      chat('untimed', { meetingDate: '2026-12-10' }),
      chat('evening', { meetingDate: '2026-12-10', meetingTime: '19:30' }),
      chat('future', { meetingDate: '2027-01-05' }),
    ]
    expect(sortChats(chats).map((c) => c.id)).toEqual(['future', 'evening', 'noon', 'untimed', 'old'])
  })

  it('names a chat by contact and company, with a fallback', () => {
    expect(chatTitle(chat('a', { contactName: 'Mei Lin', company: 'Harborview' }))).toBe('Mei Lin · Harborview')
    expect(chatTitle(chat('a', { company: 'Harborview' }))).toBe('Harborview')
    expect(chatTitle(chat('a'))).toBe('Coffee chat')
    setActiveLocale('zh-TW')
    expect(chatTitle(chat('a'))).toBe('Coffee Chat')
  })

  it('counts answered questions', () => {
    const c = chat('a', { selectedQuestions: [entry('1', 0, { answer: 'Yes' }), entry('2', 1, { answer: '  ' }), entry('3', 2)] })
    expect(answeredCount(c)).toEqual({ answered: 1, total: 3 })
  })
})

describe('question bank', () => {
  const workspace = (extra = {}) => ({
    settings: { favoriteBuiltinQuestionKeys: ['advice.earlier'] },
    coffeeChatQuestions: [
      { id: 'c2', text: 'Which data tools do you use?', topic: 'role_responsibilities', favorite: false, createdAt: '2026-12-02' },
      { id: 'c1', text: 'How do juniors pick an industry?', topic: 'career_path', favorite: true, createdAt: '2026-12-01' },
    ],
    ...extra,
  })

  it('lists built-in and custom questions by topic, built-in first', () => {
    const items = listBankQuestions(workspace())
    expect(items).toHaveLength(BUILTIN_QUESTIONS.length + 2)
    const careerPath = items.filter((i) => i.topic === 'career_path')
    expect(careerPath.map((i) => i.source)).toEqual(['builtin', 'builtin', 'builtin', 'custom'])
    expect(items.find((i) => i.key === 'advice.earlier').favorite).toBe(true)
    expect(items.find((i) => i.key === 'role.success').favorite).toBe(false)
    expect(items.find((i) => i.id === 'c1')).toMatchObject({ source: 'custom', favorite: true, text: 'How do juniors pick an industry?' })
  })

  it('shows built-in text in the interface language and custom text as written', () => {
    setActiveLocale('zh-TW')
    const items = listBankQuestions(workspace())
    expect(items.find((i) => i.key === 'role.success').text).toBe('您的職位如何衡量工作是否成功？')
    expect(items.find((i) => i.id === 'c2').text).toBe('Which data tools do you use?')
  })

  it('filters by text, topic, favorites, and source', () => {
    const items = listBankQuestions(workspace())
    const ids = (query) => filterBankQuestions(items, { q: '', topic: '', show: 'all', ...query }).map((i) => i.id)
    expect(ids({ q: 'data tools' })).toEqual(['c2'])
    expect(ids({ topic: 'career_path' })).toHaveLength(4)
    expect(ids({ show: 'favorites' })).toEqual(['c1', 'builtin:advice.earlier'])
    expect(ids({ show: 'custom' })).toEqual(['c1', 'c2'])
    expect(ids({ show: 'builtin' })).toHaveLength(BUILTIN_QUESTIONS.length)
    expect(parseBankQuery(new URLSearchParams('topic=bad&show=bad'))).toEqual({ q: '', topic: '', show: 'all' })
  })

  it('groups by topic in topic order', () => {
    const groups = groupByTopic(listBankQuestions(workspace()))
    expect(groups[0].topic).toBe('career_path')
    expect(groups.map((g) => g.topic)).toHaveLength(8)
  })
})

describe('selected questions', () => {
  const builtin = { source: 'builtin', key: 'role.success', text: 'How is success measured in your role?' }
  const custom = { source: 'custom', text: 'Which data tools do you use?' }

  it('snapshots built-in (key + text) and custom (text only) questions', () => {
    expect(toSelectedEntry(builtin, () => 'x')).toEqual({ id: 'x', builtinKey: 'role.success', text: builtin.text, answer: null, sortOrder: 0 })
    expect(toSelectedEntry(custom, () => 'y')).toEqual({ id: 'y', builtinKey: null, text: custom.text, answer: null, sortOrder: 0 })
    expect(chatOnlyEntry('  Own question ', () => 'z').text).toBe('Own question')
  })

  it('knows which bank questions are already in a chat', () => {
    const c = chat('a', { selectedQuestions: [entry('1', 0, { builtinKey: 'role.success', text: 'snapshot' }), entry('2', 1, { text: 'which DATA tools do you use? ' })] })
    expect(isInChat(c, builtin)).toBe(true)
    expect(isInChat(c, custom)).toBe(true)
    expect(isInChat(c, { source: 'builtin', key: 'advice.earlier', text: 'x' })).toBe(false)
  })

  it('treats only the same wording as a duplicate (case and spacing aside)', () => {
    const c = chat('a', { selectedQuestions: [entry('1', 0, { text: 'Which data tools do you use?' })] })
    const customQ = (text) => ({ source: 'custom', text })
    expect(isInChat(c, customQ('WHICH  data tools do you use?'))).toBe(true)
    // Similar but different questions stay available.
    expect(isInChat(c, customQ('Which data tools does your team use?'))).toBe(false)
    expect(isInChat(c, customQ('Which data tools do you use at work?'))).toBe(false)
    expect(isInChat(c, customQ('Which data tools do you use'))).toBe(false)
    // A built-in question is never matched by text, even with the same wording.
    expect(isInChat(c, { source: 'builtin', key: 'skills.most_useful', text: 'Which data tools do you use?' })).toBe(false)
  })

  it('adds after existing questions and renumbers', () => {
    const c = chat('a', { selectedQuestions: [entry('b', 1), entry('a', 0)] })
    const list = addEntries(c, [toSelectedEntry(builtin, seqId), chatOnlyEntry('Mine', seqId)])
    expect(list.map((e) => [e.id.startsWith('new') ? 'new' : e.id, e.sortOrder])).toEqual([['a', 0], ['b', 1], ['new', 2], ['new', 3]])
  })

  it('removes and moves questions, keeping sortOrder 0…n-1', () => {
    const c = chat('a', { selectedQuestions: [entry('a', 0), entry('b', 1), entry('c', 2)] })
    expect(removeEntry(c, 'b').map((e) => [e.id, e.sortOrder])).toEqual([['a', 0], ['c', 1]])
    expect(moveEntry(c, 'c', 'up').map((e) => e.id)).toEqual(['a', 'c', 'b'])
    expect(moveEntry(c, 'a', 'up')).toBeNull()
    expect(moveEntry(c, 'c', 'down')).toBeNull()
    expect(chatQuestions(c).map((e) => e.id)).toEqual(['a', 'b', 'c']) // input untouched
  })

  it('edits answers, and text only for questions that are not built-in', () => {
    const c = chat('a', { selectedQuestions: [entry('a', 0, { builtinKey: 'role.success', text: 'snap' }), entry('b', 1, { answer: 'old' })] })
    const list = applyEntryEdits(c, { a: { answer: 'OKRs', text: 'changed' }, b: { answer: '   ', text: 'New text' } })
    expect(list[0]).toMatchObject({ answer: 'OKRs', text: 'snap' })
    expect(list[1]).toMatchObject({ answer: null, text: 'New text' })
  })
})
