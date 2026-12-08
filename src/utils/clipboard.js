/**
 * Copies text with the native Clipboard API (02 decision: native first).
 * Resolves true on success, false when the API is missing, blocked
 * (e.g. non-secure context or denied permission), or fails — the caller
 * then falls back to selecting the text for a manual Ctrl/Cmd+C.
 */
export async function copyText(text, clipboard = globalThis.navigator?.clipboard) {
  if (!clipboard?.writeText) return false
  try {
    await clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
