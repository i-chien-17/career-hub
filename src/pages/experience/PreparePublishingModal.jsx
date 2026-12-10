import { Copy, ShieldAlert } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormErrorSummary from '../../components/ui/FormErrorSummary.jsx'
import Modal from '../../components/ui/Modal.jsx'
import ExternalChangeNotice from '../../components/workspace/ExternalChangeNotice.jsx'
import { errorsByField } from '../../data/validators.js'
import { localizeError } from '../../i18n/errors.js'
import { buildPublishingCopy, reviewTitle } from '../../selectors/reviews.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { copyText } from '../../utils/clipboard.js'
import { PublishFields } from './ReviewFormModal.jsx'

const PUBLISH_FIELDS = ['publishStatus', 'publishPlatform', 'publishUrl', 'publishedDate']
const REMINDER = 'Before sharing, remove confidential company information, client data, and any non-public information.'

/**
 * Prepare for Publishing, V0.1 minimal (03 §3.4, 02 §B7.1):
 * reminder, editable plain-text copy (edits are not saved), Copy, and
 * publish metadata saved to the review. The review's notes are never
 * changed here; nothing is posted and no external service is called.
 * Render only while open.
 */
export default function PreparePublishingModal({ review, onClose }) {
  const { updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const textareaId = useId()
  const textareaRef = useRef(null)
  const formId = useId()
  const formRef = useRef(null)

  // Generated once from the saved review; edits stay in this panel only.
  const [copy, setCopy] = useState(() => buildPublishingCopy(review))
  const [values, setValues] = useState(() =>
    Object.fromEntries(PUBLISH_FIELDS.map((field) => [field, review[field] ?? ''])),
  )
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)

  const bind = (field) => ({
    name: field,
    value: values[field],
    onChange: (event) => {
      setValues((current) => ({ ...current, [field]: event.target.value }))
      setErrors((current) => {
        if (!current[field]) return current
        const next = { ...current }
        delete next[field]
        return next
      })
    },
  })

  const handleCopy = async () => {
    if (await copyText(copy)) {
      showToast({ message: 'Copied to clipboard.' })
      return
    }
    // Fallback: select the text so the user can copy it manually.
    textareaRef.current?.focus()
    textareaRef.current?.select()
    showToast({ type: 'info', message: 'Copy is not available here. The text is selected — press Ctrl+C (Cmd+C on Mac).' })
  }

  const handleSave = (event) => {
    event.preventDefault()
    // Only the publish fields are sent, so the review's notes stay exactly as saved.
    const result = updateRecord('reviews', review.id, values)
    if (result.ok) {
      showToast({ message: result.changed ? 'Publishing details saved.' : 'No changes to save.' })
      onClose()
      return
    }
    if (result.notFound) {
      setMessage('This review was deleted in another tab, so publishing details can no longer be saved.')
      return
    }
    setErrors(errorsByField(result.errors ?? [], localizeError))
    setMessage(result.message ?? null)
    requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus())
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Prepare for Publishing"
      description={reviewTitle(review)}
      size="lg"
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button type="submit" variant="primary" form={formId}>
            Save Publishing Details
          </Button>
        </>
      }
    >
      <div className="publishing">
        <div className="notice notice--warning" role="note">
          <ShieldAlert size={16} aria-hidden="true" />
          <p>{REMINDER}</p>
        </div>

        <div className="form-field">
          <div className="publishing-copy-header">
            <label className="form-label" htmlFor={textareaId}>
              Shareable copy
            </label>
            <span className="publishing-unsaved" id={`${textareaId}-note`}>
              Edits are not saved
            </span>
          </div>
          <textarea
            ref={textareaRef}
            id={textareaId}
            className="textarea publishing-textarea"
            rows={14}
            value={copy}
            onChange={(event) => setCopy(event.target.value)}
            aria-describedby={`${textareaId}-note`}
            spellCheck
          />
          <div className="publishing-copy-actions">
            <Button icon={Copy} onClick={handleCopy}>
              Copy
            </Button>
            <span className="form-hint">Generated from the saved review. Tags and links to opportunities are never included.</span>
          </div>
        </div>

        <form id={formId} ref={formRef} className="record-form" noValidate onSubmit={handleSave}>
          <h3 className="form-section-title">Publishing details</h3>
          <p className="form-hint publishing-hint">After you publish manually, record where and when. Only these fields are saved.</p>
          <ExternalChangeNotice />
          <FormErrorSummary errors={errors} message={message} />
          <PublishFields bind={bind} errors={errors} />
        </form>
      </div>
    </Modal>
  )
}
