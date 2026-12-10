import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { t } from '../../i18n/index.js'

const ICONS = { success: CheckCircle2, error: AlertTriangle, info: Info }

/**
 * Toast stack + screen-reader announcements.
 *
 * Visual stack: a `popover="manual"` element, re-shown whenever toasts change,
 * so it stays above any open modal <dialog> (both live in the browser top layer).
 *
 * Announcements: two always-present visually hidden live regions (polite for
 * success/info, assertive for errors), because a hidden popover cannot announce.
 */
export default function Toast({ toasts, onDismiss }) {
  const stackRef = useRef(null)

  useEffect(() => {
    const stack = stackRef.current
    if (!stack || typeof stack.showPopover !== 'function') return
    try {
      if (stack.matches(':popover-open')) stack.hidePopover()
      if (toasts.length > 0) stack.showPopover()
    } catch {
      // Popover API unsupported or element not connected: the stack still renders in place.
    }
  }, [toasts])

  const latest = toasts.at(-1)
  const politeMessage = latest && latest.type !== 'error' ? latest.message : ''
  const assertiveMessage = latest && latest.type === 'error' ? latest.message : ''

  return (
    <>
      <div className="visually-hidden" role="status" aria-live="polite">
        {politeMessage}
      </div>
      <div className="visually-hidden" role="alert" aria-live="assertive">
        {assertiveMessage}
      </div>

      <div ref={stackRef} className="toast-stack" popover="manual">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] ?? Info
          return (
            <div key={toast.id} className={`toast toast--${toast.type}`}>
              <Icon className="toast-icon" size={18} aria-hidden="true" />
              <p className="toast-message">{toast.message}</p>
              <button
                type="button"
                className="toast-dismiss"
                onClick={() => onDismiss(toast.id)}
                aria-label={t('common.dismissNotification')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </>
  )
}
