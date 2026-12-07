/**
 * URL helpers (pure). 02 §B12.1: URLs must be absolute http/https.
 */

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:'])

/**
 * True when `value` is an absolute URL using http or https with a host.
 * Rejects javascript:, data:, mailto:, relative paths, and bare domains.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isSafeHttpUrl(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed) return false
  try {
    const url = new URL(trimmed)
    return ALLOWED_PROTOCOLS.has(url.protocol) && url.hostname.length > 0
  } catch {
    return false
  }
}

/**
 * Short, readable form of a URL for display (host + path, no protocol or trailing slash).
 * Returns the input unchanged if it is not a safe URL.
 * @param {string} value
 * @returns {string}
 */
export function formatUrlForDisplay(value) {
  if (!isSafeHttpUrl(value)) return value
  const url = new URL(value.trim())
  const path = url.pathname === '/' ? '' : url.pathname.replace(/\/$/, '')
  return `${url.hostname.replace(/^www\./, '')}${path}`
}
