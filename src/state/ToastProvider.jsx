import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Toast from '../components/ui/Toast.jsx'
import { ToastContext } from './ToastContext.js'

const MAX_TOASTS = 3
const DEFAULT_DURATION = { success: 4000, info: 4000, error: 7000 }

/**
 * Holds the toast queue and auto-dismiss timers. Wrap the app once.
 */
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const nextId = useRef(1)

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const showToast = useCallback(
    ({ message, type = 'success', duration }) => {
      const id = nextId.current++
      setToasts((current) => [...current, { id, message, type }].slice(-MAX_TOASTS))
      const ms = duration ?? DEFAULT_DURATION[type] ?? DEFAULT_DURATION.info
      timers.current.set(
        id,
        setTimeout(() => dismissToast(id), ms),
      )
      return id
    },
    [dismissToast],
  )

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach(clearTimeout)
      pending.clear()
    }
  }, [])

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  )
}
