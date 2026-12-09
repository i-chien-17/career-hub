import { describe, expect, it } from 'vitest'
import { addDismissedTip, isTipDismissed, TIP_IDS } from './tips.js'

describe('tips', () => {
  it('has unique ids', () => {
    const ids = Object.values(TIP_IDS)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('reports whether a tip was dismissed', () => {
    expect(isTipDismissed({ dismissedTips: ['a'] }, 'a')).toBe(true)
    expect(isTipDismissed({ dismissedTips: ['a'] }, 'b')).toBe(false)
    expect(isTipDismissed({}, 'a')).toBe(false)
    expect(isTipDismissed(null, 'a')).toBe(false)
  })

  it('adds an id once and ignores invalid ids', () => {
    expect(addDismissedTip([], 'a')).toEqual(['a'])
    expect(addDismissedTip(['a'], 'a')).toEqual(['a'])
    expect(addDismissedTip(['a'], 'b')).toEqual(['a', 'b'])
    expect(addDismissedTip(undefined, 'a')).toEqual(['a'])
    expect(addDismissedTip(['a'], '')).toEqual(['a'])
    expect(addDismissedTip(['a'], 3)).toEqual(['a'])
  })

  it('does not mutate the input list', () => {
    const list = ['a']
    addDismissedTip(list, 'b')
    expect(list).toEqual(['a'])
  })
})
