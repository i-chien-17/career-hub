/**
 * Focus-trap helpers for Modal.
 *
 * Why this exists: `dialog.showModal()` makes the rest of the page inert, but the
 * HTML spec does not make Tab wrap inside the dialog. Tabbing past the last
 * element moves focus out of the document (e.g. to Chrome's address bar).
 * Modal therefore wraps Tab / Shift+Tab itself using these helpers.
 */

export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/** Default visibility check (browser only). */
function isRendered(element) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'
}

/**
 * Tabbable elements inside `container`, in DOM order.
 * Excludes elements inside `inert` subtrees, with tabindex="-1", or not rendered.
 * @param {ParentNode} container
 * @param {(el: Element) => boolean} [isVisible] injectable for tests
 * @returns {HTMLElement[]}
 */
export function getFocusableElements(container, isVisible = isRendered) {
  if (!container) return []
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element.getAttribute('tabindex') !== '-1' && !element.closest('[inert]') && isVisible(element),
  )
}

/**
 * Decides where Tab / Shift+Tab should move focus inside a trap.
 * Returns the index to focus, or null to let the browser move focus normally
 * (safe because everything outside a modal dialog is inert).
 *
 * @param {{ count: number, currentIndex: number, shiftKey: boolean }} args
 *   currentIndex: index of the focused element, or -1 if focus is elsewhere
 *   (e.g. on the dialog itself).
 * @returns {number | null}
 */
export function getWrapIndex({ count, currentIndex, shiftKey }) {
  if (count <= 0) return null
  if (currentIndex < 0) return shiftKey ? count - 1 : 0
  if (!shiftKey && currentIndex === count - 1) return 0
  if (shiftKey && currentIndex === 0) return count - 1
  return null
}
