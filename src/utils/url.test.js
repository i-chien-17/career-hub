import { describe, expect, it } from 'vitest'
import { formatUrlForDisplay, isSafeHttpUrl } from './url.js'

describe('isSafeHttpUrl', () => {
  it.each([
    'https://example.com',
    'http://example.com/path?q=1#hash',
    '  https://example.com/with-spaces  ',
    'HTTPS://EXAMPLE.COM',
    'https://sub.example.co.uk:8080/a/b',
  ])('accepts %j', (value) => {
    expect(isSafeHttpUrl(value)).toBe(true)
  })

  it.each([
    'javascript:alert(1)',
    '  javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'mailto:someone@example.com',
    'ftp://example.com',
    'file:///C:/secret.txt',
    '/relative/path',
    'example.com',
    'http://',
    'https://',
    '',
    '   ',
    null,
    undefined,
    42,
  ])('rejects %j', (value) => {
    expect(isSafeHttpUrl(value)).toBe(false)
  })
})

describe('formatUrlForDisplay', () => {
  it('drops protocol, www, and trailing slash', () => {
    expect(formatUrlForDisplay('https://www.example.com/')).toBe('example.com')
    expect(formatUrlForDisplay('https://example.com/jobs/123/')).toBe('example.com/jobs/123')
  })

  it('returns unsafe input unchanged', () => {
    expect(formatUrlForDisplay('javascript:alert(1)')).toBe('javascript:alert(1)')
  })
})
