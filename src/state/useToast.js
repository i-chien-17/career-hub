import { useContext } from 'react'
import { ToastContext } from './ToastContext.js'

/**
 * const { showToast } = useToast()
 * showToast({ message: 'Opportunity saved' })                 // success (default)
 * showToast({ message: 'Could not save', type: 'error' })
 */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
