/**
 * UUID v4 generation (02 §B2, §C5): native crypto.randomUUID() first;
 * fallback for non-secure contexts (e.g. http://<LAN-IP>) where randomUUID
 * is unavailable but getRandomValues usually still exists.
 */

/**
 * @param {Crypto | undefined} [cryptoObj] injectable for tests
 * @returns {string}
 */
export function createId(cryptoObj = globalThis.crypto) {
  if (typeof cryptoObj?.randomUUID === 'function') {
    try {
      return cryptoObj.randomUUID()
    } catch {
      // fall through to the fallback generator
    }
  }
  return fallbackUuidV4(cryptoObj)
}

function fallbackUuidV4(cryptoObj) {
  const bytes = new Uint8Array(16)
  if (typeof cryptoObj?.getRandomValues === 'function') {
    cryptoObj.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // RFC 4122 variant
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
