import { afterEach, describe, expect, it } from 'vitest'
import { STORAGE_KEYS } from '../data/schema.js'
import { validateEvaluationWeights, validateRecord, normalizeRecord } from '../data/validators.js'
import { createStorageService } from '../services/storageService.js'
import { createPersonalWorkspace, ensureDemo, exportPersonal, openWorkspace, resetDemo } from '../services/workspaceStore.js'
import { createMemoryStorage } from '../test/memoryStorage.js'
import {
  describeDeadline,
  formatDate,
  formatMonthYear,
  formatNumber,
  formatShortDate,
  joinWithAnd,
  weekdayNames,
} from '../utils/format.js'
import en from './dictionaries/en/index.js'
import zhTW from './dictionaries/zh-TW/index.js'
import { localizeError } from './errors.js'
import { DEFAULT_LOCALE, LOCALES, SUPPORTED_LOCALES, detectLocale, setActiveLocale, t, translate } from './index.js'
import { readLocale, saveLocale } from './localeStore.js'

afterEach(() => setActiveLocale('en'))

const isPluralNode = (node) => node !== null && typeof node === 'object' && typeof node.other === 'string'

/** Flattens a dictionary to { 'a.b.c': string | pluralObject }. */
function flatten(node, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string' || isPluralNode(value)) out[path] = value
    else flatten(value, path, out)
  }
  return out
}

const placeholders = (value) => {
  const texts = typeof value === 'string' ? [value] : Object.values(value)
  return [...new Set(texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1])))].sort()
}

describe('dictionaries', () => {
  const flat = Object.fromEntries(SUPPORTED_LOCALES.map((locale) => [locale, flatten(LOCALES[locale].dictionary)]))
  const reference = flat[DEFAULT_LOCALE]

  it('registers en and zh-TW with their dictionaries', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'zh-TW'])
    expect(LOCALES.en.dictionary).toBe(en)
    expect(LOCALES['zh-TW'].dictionary).toBe(zhTW)
  })

  it.each(SUPPORTED_LOCALES)('%s has exactly the same keys as English', (locale) => {
    expect(Object.keys(flat[locale]).sort()).toEqual(Object.keys(reference).sort())
  })

  it.each(SUPPORTED_LOCALES)('%s has no empty values and every plural has an "other" form', (locale) => {
    for (const [key, value] of Object.entries(flat[locale])) {
      const texts = typeof value === 'string' ? [value] : Object.values(value)
      expect(texts.every((text) => typeof text === 'string' && text.trim() !== ''), key).toBe(true)
      if (typeof value !== 'string') expect(typeof value.other, key).toBe('string')
    }
  })

  it.each(SUPPORTED_LOCALES)('%s uses the same {placeholders} as English', (locale) => {
    for (const [key, value] of Object.entries(flat[locale])) {
      expect(placeholders(value), key).toEqual(placeholders(reference[key]))
    }
  })

  it('zh-TW puts no space between Chinese and English, numbers, or {placeholders} (docs/09)', () => {
    const cjk = '[\\u3400-\\u9fff\\u3000-\\u303f\\uff00-\\uffef]'
    const spaced = new RegExp(`${cjk} +[A-Za-z0-9{(]|[A-Za-z0-9})%/] +${cjk}`)
    const texts = (value) => (typeof value === 'string' ? [value] : Object.values(value))
    for (const [key, value] of Object.entries(flat['zh-TW'])) {
      for (const text of texts(value)) expect(spaced.test(text), `${key}: ${text}`).toBe(false)
    }
    const demoTexts = JSON.stringify(LOCALES['zh-TW'].demo).match(/"(?:[^"\\]|\\.)*"/g)
    for (const text of demoTexts) expect(spaced.test(text), text).toBe(false)
  })

  it('uses the confirmed glossary for module names (docs/09)', () => {
    expect(zhTW.nav.items).toEqual({
      dashboard: '總覽',
      opportunities: '職涯機會',
      interviewPrep: '面試準備',
      events: '企業活動',
      knowledge: '知識庫',
      resources: '資源目錄',
      experience: '經歷中心',
      contacts: '聯絡人',
      coffeeChats: 'Coffee Chat',
      inbox: '職涯收集箱',
      roadmap: '職涯藍圖',
      calendar: '職涯行事曆',
      settings: '設定',
      help: '使用說明',
    })
    expect(zhTW.nav.groups).toEqual({ discover: '探索', connect: '人脈', develop: '發展', organize: '整理' })
  })
})

describe('detectLocale (D19)', () => {
  it.each([
    [['zh-TW'], 'zh-TW'],
    [['zh-tw'], 'zh-TW'],
    [['zh_TW'], 'zh-TW'],
    [['zh-HK'], 'zh-TW'],
    [['zh-MO'], 'zh-TW'],
    [['zh-Hant'], 'zh-TW'],
    [['zh-Hant-TW'], 'zh-TW'],
    [['zh-CN'], 'en'],
    [['zh-Hans'], 'en'],
    [['zh'], 'en'],
    [['en-US'], 'en'],
    [['fr-FR', 'zh-TW'], 'zh-TW'],
    [['en-GB', 'zh-TW'], 'en'],
    [['ja'], 'en'],
    [[], 'en'],
    [undefined, 'en'],
  ])('%j → %s', (languages, expected) => {
    expect(detectLocale(languages)).toBe(expected)
  })
})

describe('translate', () => {
  it('interpolates params and keeps unknown placeholders', () => {
    expect(translate('en', 'validation.required', { label: 'Title' })).toBe('Title is required.')
    expect(translate('zh-TW', 'validation.required', { label: '標題' })).toBe('請填寫標題。')
    expect(translate('en', 'validation.required')).toBe('{label} is required.')
  })

  it('chooses plural forms per language', () => {
    expect(translate('en', 'deadline.inDays', { count: 1 })).toBe('In 1 day')
    expect(translate('en', 'deadline.inDays', { count: 5 })).toBe('In 5 days')
    expect(translate('zh-TW', 'deadline.inDays', { count: 1 })).toBe('1天後')
    expect(translate('zh-TW', 'deadline.inDays', { count: 5 })).toBe('5天後')
  })

  it('falls back to options.fallback, then to the key', () => {
    expect(translate('zh-TW', 'no.such.key', {}, { fallback: 'X' })).toBe('X')
    expect(translate('en', 'no.such.key', {}, { fallback: 'X' })).toBe('X')
  })

  it('t() follows the active locale; unsupported values select English', () => {
    expect(t('nav.items.settings')).toBe('Settings')
    setActiveLocale('zh-TW')
    expect(t('nav.items.settings')).toBe('設定')
    expect(setActiveLocale('fr')).toBe('en')
    expect(t('nav.items.settings')).toBe('Settings')
  })
})

describe('formatting by language', () => {
  it('formats dates as in the spec (§3.1)', () => {
    expect(formatDate('2026-12-10', 'en')).toBe('Dec 10, 2026')
    expect(formatDate('2026-12-10', 'zh-TW')).toBe('2026年12月10日')
    expect(formatShortDate('2026-12-10', 'zh-TW')).toBe('12月10日')
    expect(formatMonthYear({ year: 2026, month: 12 }, 'en')).toBe('December 2026')
    expect(formatMonthYear({ year: 2026, month: 12 }, 'zh-TW')).toBe('2026年12月')
  })

  it('uses the active language by default', () => {
    expect(formatDate('2026-12-10')).toBe('Dec 10, 2026')
    setActiveLocale('zh-TW')
    expect(formatDate('2026-12-10')).toBe('2026年12月10日')
    expect(describeDeadline('2026-12-08', '2026-12-10').label).toBe('已逾期2天')
  })

  it('formats numbers, lists, weekdays, and deadline hints', () => {
    expect(formatNumber(12345.5, 'en')).toBe('12,345.5')
    expect(formatNumber(12345.5, 'zh-TW')).toBe('12,345.5')
    expect(joinWithAnd(['a', 'b', 'c'], 'en')).toBe('a, b, and c')
    expect(joinWithAnd(['a', 'b'], 'en')).toBe('a and b')
    expect(joinWithAnd(['a', 'b', 'c'], 'zh-TW')).toBe('a、b和c')
    expect(weekdayNames('en')[0]).toEqual({ short: 'Sun', long: 'Sunday' })
    expect(weekdayNames('zh-TW')[0]).toEqual({ short: '週日', long: '星期日' })
    expect(describeDeadline('2026-12-11', '2026-12-10', 'zh-TW')).toEqual({ label: '明天截止', tone: 'warning' })
    expect(describeDeadline('2026-12-09', '2026-12-10', 'en')).toEqual({ label: 'Overdue by 1 day', tone: 'danger' })
  })
})

describe('validation messages', () => {
  const invalidOpportunity = normalizeRecord('opportunities', { company: 'Acme', position: '', category: 'internship', jobUrl: 'ftp://x' })

  it('validators return codes and params with the English message kept', () => {
    const errors = validateRecord('opportunities', invalidOpportunity)
    const title = errors.find((error) => error.field === 'position')
    expect(title).toMatchObject({ code: 'required', params: { collection: 'opportunities', field: 'position' }, message: 'Position is required.' })
    expect(errors.find((error) => error.field === 'jobUrl')).toMatchObject({ code: 'invalidUrl' })
  })

  it('localizeError translates into the active language', () => {
    const errors = validateRecord('opportunities', invalidOpportunity)
    const url = errors.find((error) => error.field === 'jobUrl')
    expect(localizeError(url)).toBe('Job URL must be a full http:// or https:// URL.')
    setActiveLocale('zh-TW')
    expect(localizeError(url)).toBe('職缺網址必須是以http://或https://開頭的完整網址。')
    const [total] = validateEvaluationWeights({ interest: 50, skillMatch: 10, careerValue: 10, workingConditions: 10, applicationFeasibility: 10 })
    expect(localizeError(total)).toBe('權重合計必須為100%（目前為90%）。')
  })

  it('falls back to the English message for errors without a code', () => {
    setActiveLocale('zh-TW')
    expect(localizeError({ field: 'x', message: 'Plain message.' })).toBe('Plain message.')
  })
})

describe('language preference storage', () => {
  const setup = () => {
    const storage = createMemoryStorage()
    const service = createStorageService({ storage, eventTarget: null })
    return { storage, service }
  }

  it('detects from the browser until the user chooses, then keeps the choice', () => {
    const { service } = setup()
    expect(service.readMeta().locale).toBeNull()
    expect(readLocale(service, ['zh-TW'])).toBe('zh-TW')
    expect(saveLocale(service, 'en')).toEqual({ ok: true })
    expect(readLocale(service, ['zh-TW'])).toBe('en')
  })

  it('rejects unsupported languages and ignores invalid stored values', () => {
    const { service, storage } = setup()
    expect(saveLocale(service, 'fr').ok).toBe(false)
    storage.setItem(STORAGE_KEYS.meta, JSON.stringify({ locale: 'xx' }))
    expect(service.readMeta().locale).toBeNull()
  })

  it('switching language changes only meta, never workspace data', () => {
    const { service, storage } = setup()
    const now = new Date('2026-12-10T08:00:00Z')
    createPersonalWorkspace(service, { now })
    ensureDemo(service, { now })
    const before = storage.snapshot()

    saveLocale(service, 'zh-TW')
    saveLocale(service, 'en')
    saveLocale(service, 'zh-TW')

    const after = storage.snapshot()
    expect(after[STORAGE_KEYS.personal]).toBe(before[STORAGE_KEYS.personal])
    expect(after[STORAGE_KEYS.demo]).toBe(before[STORAGE_KEYS.demo])
    expect(JSON.parse(after[STORAGE_KEYS.meta]).locale).toBe('zh-TW')
  })

  it('seeds and resets Demo in the current language; switching language keeps existing Demo text (D22)', () => {
    const { service } = setup()
    const now = new Date('2026-12-10T08:00:00Z')
    setActiveLocale('zh-TW')
    const seeded = openWorkspace(service, 'demo', { now })
    expect(seeded.workspace.opportunities[0].position).toBe('資料分析實習生')

    setActiveLocale('en')
    expect(openWorkspace(service, 'demo', { now }).workspace.opportunities[0].position).toBe('資料分析實習生')

    const reset = resetDemo(service, { now })
    expect(reset.workspace.opportunities[0].position).toBe('Data Analyst Intern')
    expect(resetDemo(service, { now, locale: 'zh-TW' }).workspace.inboxItems[0].content).toMatch(/共享單車/)
  })

  it('keeps the language when other meta fields change, and never exports it', () => {
    const { service } = setup()
    createPersonalWorkspace(service, { now: new Date('2026-12-10T08:00:00Z') })
    saveLocale(service, 'zh-TW')
    const exported = exportPersonal(service, { now: new Date('2026-12-10T09:00:00Z') })
    expect(exported.ok).toBe(true)
    expect(service.readMeta()).toMatchObject({ locale: 'zh-TW', lastExportAt: '2026-12-10T09:00:00.000Z' })
    expect(exported.text).not.toContain('locale')
  })
})
