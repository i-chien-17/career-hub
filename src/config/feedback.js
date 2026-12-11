/**
 * Developer Feedback (V0.4 F09, FR-DF-04): the one place for the external
 * form's address. The form itself has the Bug Report / Feature Request /
 * General Feedback options (FR-DF-01–03). Set to null to hide every entry.
 */
import { version } from '../../package.json'
import { isSafeHttpUrl } from '../utils/url.js'

export const FEEDBACK_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSec88wZUPHEcZzJ1eAiSSvtLRaeOrrkhrYKZ2k8Y_SCE5rz3g/viewform?usp=header'

export const APP_VERSION = version

/** The form address to link to, or null when it is not set (no entry is shown). */
export const feedbackFormUrl = (url = FEEDBACK_FORM_URL) => (isSafeHttpUrl(url) ? url.trim() : null)

/**
 * "Copy version info" text (FR-DF-06). Only copied when the user asks;
 * nothing is attached to the form automatically.
 */
export function versionInfoText({ version: appVersion = APP_VERSION, locale, userAgent }) {
  return [`Career Hub ${appVersion}`, `Interface language: ${locale}`, `Browser: ${userAgent || 'unknown'}`].join('\n')
}
