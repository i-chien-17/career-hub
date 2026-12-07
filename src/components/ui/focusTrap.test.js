import { describe, expect, it } from 'vitest'
import { FOCUSABLE_SELECTOR, getFocusableElements, getWrapIndex } from './focusTrap.js'

describe('getWrapIndex', () => {
  it('wraps Tab from the last element to the first', () => {
    expect(getWrapIndex({ count: 4, currentIndex: 3, shiftKey: false })).toBe(0)
  })

  it('wraps Shift+Tab from the first element to the last', () => {
    expect(getWrapIndex({ count: 4, currentIndex: 0, shiftKey: true })).toBe(3)
  })

  it('lets the browser handle movement between middle elements', () => {
    expect(getWrapIndex({ count: 4, currentIndex: 1, shiftKey: false })).toBeNull()
    expect(getWrapIndex({ count: 4, currentIndex: 2, shiftKey: true })).toBeNull()
    expect(getWrapIndex({ count: 4, currentIndex: 0, shiftKey: false })).toBeNull()
    expect(getWrapIndex({ count: 4, currentIndex: 3, shiftKey: true })).toBeNull()
  })

  it('moves focus into the trap when focus is on the dialog itself', () => {
    expect(getWrapIndex({ count: 4, currentIndex: -1, shiftKey: false })).toBe(0)
    expect(getWrapIndex({ count: 4, currentIndex: -1, shiftKey: true })).toBe(3)
  })

  it('keeps a single focusable element focused in both directions', () => {
    expect(getWrapIndex({ count: 1, currentIndex: 0, shiftKey: false })).toBe(0)
    expect(getWrapIndex({ count: 1, currentIndex: 0, shiftKey: true })).toBe(0)
  })

  it('returns null when there is nothing focusable', () => {
    expect(getWrapIndex({ count: 0, currentIndex: -1, shiftKey: false })).toBeNull()
  })

  it('cycles through every element and back when pressing Tab repeatedly', () => {
    const count = 5
    let index = 0
    const visited = [index]
    for (let step = 0; step < count; step += 1) {
      const wrap = getWrapIndex({ count, currentIndex: index, shiftKey: false })
      index = wrap ?? index + 1 // null = browser moves to the next element
      visited.push(index)
    }
    expect(visited).toEqual([0, 1, 2, 3, 4, 0])
  })

  it('cycles backwards with Shift+Tab', () => {
    const count = 3
    let index = 0
    const visited = [index]
    for (let step = 0; step < count; step += 1) {
      const wrap = getWrapIndex({ count, currentIndex: index, shiftKey: true })
      index = wrap ?? index - 1
      visited.push(index)
    }
    expect(visited).toEqual([0, 2, 1, 0])
  })
})

describe('getFocusableElements', () => {
  // Minimal element stand-ins (tests run in Node without a DOM).
  const el = (name, { tabindex = null, inert = false, visible = true } = {}) => ({
    name,
    visible,
    getAttribute: (attr) => (attr === 'tabindex' ? tabindex : null),
    closest: (selector) => (selector === '[inert]' && inert ? {} : null),
  })
  const container = (elements) => ({
    querySelectorAll: (selector) => {
      expect(selector).toBe(FOCUSABLE_SELECTOR)
      return elements
    },
  })
  const isVisible = (element) => element.visible

  it('keeps DOM order and drops tabindex=-1, inert, and hidden elements', () => {
    const elements = [
      el('close'),
      el('skipped', { tabindex: '-1' }),
      el('input'),
      el('insideInert', { inert: true }),
      el('hidden', { visible: false }),
      el('save'),
    ]
    const result = getFocusableElements(container(elements), isVisible)
    expect(result.map((element) => element.name)).toEqual(['close', 'input', 'save'])
  })

  it('returns an empty list for a missing container', () => {
    expect(getFocusableElements(null)).toEqual([])
  })

  it('selector excludes disabled controls and hidden inputs', () => {
    expect(FOCUSABLE_SELECTOR).toContain('button:not([disabled])')
    expect(FOCUSABLE_SELECTOR).toContain('input:not([disabled]):not([type="hidden"])')
  })
})
