import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { getFocusableElements, getWrapIndex } from './focusTrap.js'
import { t } from '../../i18n/index.js'

/**
 * Modal built on the native <dialog> element (showModal):
 * - the browser makes the rest of the page inert and fires `cancel` on Esc;
 * - Tab / Shift+Tab wrap inside the dialog (handled here: showModal does NOT
 *   wrap focus; without this, Tab from the last element leaves the page);
 * - Esc and backdrop clicks call `onClose` (the parent owns `open`);
 * - focus returns to the element that was focused before opening;
 * - content is rendered only while open, so forms reset between openings.
 *
 * size: sm | md | lg
 * initialFocusRef: element to focus after opening (default: first focusable).
 * closeOnBackdrop: set false for dialogs that must not close by accident.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  initialFocusRef,
  closeOnBackdrop = true,
}) {
  const dialogRef = useRef(null)
  const restoreFocusRef = useRef(null)
  const pointerDownOnBackdrop = useRef(false)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      restoreFocusRef.current = document.activeElement
      dialog.showModal()
      initialFocusRef?.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
      restoreFocusRef.current?.focus?.()
      restoreFocusRef.current = null
    }
  }, [open, initialFocusRef])

  // If the modal unmounts while open, close it and restore focus.
  useEffect(() => {
    const dialog = dialogRef.current
    return () => {
      if (dialog?.open) {
        dialog.close()
        restoreFocusRef.current?.focus?.()
      }
    }
  }, [])

  const handleCancel = (event) => {
    event.preventDefault() // keep `open` controlled by the parent
    onClose?.()
  }

  // Keep Tab / Shift+Tab cycling inside the dialog.
  const handleKeyDown = (event) => {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return
    const dialog = dialogRef.current
    const focusable = getFocusableElements(dialog)

    if (focusable.length === 0) {
      event.preventDefault()
      dialog.focus()
      return
    }

    const target = getWrapIndex({
      count: focusable.length,
      currentIndex: focusable.indexOf(document.activeElement),
      shiftKey: event.shiftKey,
    })
    if (target !== null) {
      event.preventDefault()
      focusable[target].focus()
    }
  }

  // Close only when both press and release happen on the backdrop,
  // so selecting text inside and releasing outside does not close the modal.
  const handlePointerDown = (event) => {
    pointerDownOnBackdrop.current = event.target === dialogRef.current
  }
  const handleClick = (event) => {
    if (closeOnBackdrop && pointerDownOnBackdrop.current && event.target === dialogRef.current) {
      onClose?.()
    }
    pointerDownOnBackdrop.current = false
  }

  // Backdrop click is a mouse convenience; keyboard users close with Esc (native).
  return (
    <dialog
      ref={dialogRef}
      className={`modal modal--${size}`}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      tabIndex={-1}
      onCancel={handleCancel}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {open && (
        <div className="modal-panel">
          <header className="modal-header">
            <div>
              <h2 id={titleId} className="modal-title">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="modal-description">
                  {description}
                </p>
              )}
            </div>
            <button type="button" className="icon-button modal-close" onClick={onClose} aria-label={t('common.close')}>
              <X size={18} aria-hidden="true" />
            </button>
          </header>
          <div className="modal-body">{children}</div>
          {footer && <footer className="modal-footer">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
