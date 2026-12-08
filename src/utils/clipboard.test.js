import { describe, expect, it } from 'vitest'
import { copyText } from './clipboard.js'

describe('copyText', () => {
  it('writes with the Clipboard API and resolves true', async () => {
    let written = null
    expect(await copyText('hello', { writeText: async (t) => (written = t) })).toBe(true)
    expect(written).toBe('hello')
  })

  it('resolves false when the API is missing or rejects (caller falls back)', async () => {
    expect(await copyText('x', undefined)).toBe(false)
    expect(await copyText('x', {})).toBe(false)
    expect(await copyText('x', { writeText: async () => { throw new Error('denied') } })).toBe(false)
  })
})
