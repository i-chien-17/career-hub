import { describe, expect, it } from 'vitest'
import { UUID_V4_RE, createId } from './id.js'

describe('createId', () => {
  it('uses native randomUUID when available', () => {
    const fake = { randomUUID: () => 'native-id' }
    expect(createId(fake)).toBe('native-id')
  })

  it('falls back to getRandomValues when randomUUID is missing (non-secure context)', () => {
    const fake = { getRandomValues: (bytes) => globalThis.crypto.getRandomValues(bytes) }
    expect(createId(fake)).toMatch(UUID_V4_RE)
  })

  it('falls back when randomUUID throws', () => {
    const fake = {
      randomUUID: () => {
        throw new Error('not allowed')
      },
      getRandomValues: (bytes) => globalThis.crypto.getRandomValues(bytes),
    }
    expect(createId(fake)).toMatch(UUID_V4_RE)
  })

  it('still produces a v4-shaped id with no crypto at all', () => {
    expect(createId(undefined)).toMatch(UUID_V4_RE)
  })

  it('produces unique ids', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => createId({ getRandomValues: (b) => globalThis.crypto.getRandomValues(b) })))
    expect(ids.size).toBe(1000)
  })
})
