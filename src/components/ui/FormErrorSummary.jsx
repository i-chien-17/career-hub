import { AlertCircle } from 'lucide-react'

/**
 * Top-of-form summary, shown only when needed (03 §2.3): field errors are
 * still shown beside each field; this tells the user how many to fix and
 * shows non-field messages such as a failed save.
 */
export default function FormErrorSummary({ errors = {}, message }) {
  const count = Object.keys(errors).length
  if (!count && !message) return null
  return (
    <div className="notice notice--danger" role="alert">
      <AlertCircle size={16} aria-hidden="true" />
      <div>
        {count > 0 && <p>Please fix {count === 1 ? 'the highlighted field' : `the ${count} highlighted fields`}.</p>}
        {message && <p>{message}</p>}
      </div>
    </div>
  )
}
