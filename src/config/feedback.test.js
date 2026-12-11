import { describe, expect, it } from 'vitest'
import packageJson from '../../package.json'
import { APP_VERSION, FEEDBACK_FORM_URL, feedbackFormUrl, versionInfoText } from './feedback.js'

describe('Developer Feedback config (V0.4 F09)', () => {
  it('uses the configured external form (https)', () => {
    expect(FEEDBACK_FORM_URL).toMatch(/^https:\/\/docs\.google\.com\/forms\//)
    expect(feedbackFormUrl()).toBe(FEEDBACK_FORM_URL)
  })

  it('shows no entry when the address is null, empty, or not http(s) (FR-DF-04)', () => {
    expect(feedbackFormUrl(null)).toBeNull()
    expect(feedbackFormUrl('')).toBeNull()
    expect(feedbackFormUrl('  ')).toBeNull()
    expect(feedbackFormUrl('javascript:alert(1)')).toBeNull()
    expect(feedbackFormUrl('mailto:dev@example.com')).toBeNull()
    expect(feedbackFormUrl(' https://example.com/form ')).toBe('https://example.com/form')
  })

  it('version info has the app version, language, and browser only (FR-DF-06)', () => {
    expect(APP_VERSION).toBe(packageJson.version)
    expect(versionInfoText({ version: '0.4.0', locale: 'zh-TW', userAgent: 'TestBrowser/1.0' })).toBe(
      'Career Hub 0.4.0\nInterface language: zh-TW\nBrowser: TestBrowser/1.0',
    )
    expect(versionInfoText({ version: '0.4.0', locale: 'en' })).toContain('Browser: unknown')
  })
})
