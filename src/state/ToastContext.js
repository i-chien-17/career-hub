import { createContext } from 'react'

/** { showToast({ message, type?, duration? }) => id, dismissToast(id) } */
export const ToastContext = createContext(null)
