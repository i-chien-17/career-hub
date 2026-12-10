import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import EnterpriseEventFormModal from '../events/EnterpriseEventFormModal.jsx'
import KnowledgeFormModal from '../knowledge/KnowledgeFormModal.jsx'
import OpportunityFormModal from '../opportunities/OpportunityFormModal.jsx'
import { buildPrompt, promptSourceKey } from '../../data/aiImport.js'
import AiImportModal from './AiImportModal.jsx'

const REVIEW_FORMS = {
  opportunities: OpportunityFormModal,
  enterpriseEvents: EnterpriseEventFormModal,
  knowledgeItems: KnowledgeFormModal,
}

const DETAIL_PATHS = { opportunities: '/opportunities', enterpriseEvents: '/events', knowledgeItems: '/knowledge' }

/**
 * AI-assisted Import (V0.3 §3.2). Render only while open.
 * Step 1 (AiImportModal): type, source, prompt, pasted JSON.
 * Step 2: the type's own record form, prefilled; the record is created only
 * on Confirm & Create (then its details open). Cancel returns to step 1 with
 * everything still filled in.
 *
 * initialType: preselected type (module page headers); source: { url, text }
 * to prefill — from a Career Inbox item (P7), whose prompt is then generated
 * right away. The Inbox item itself is never changed (§3.2: not archived or deleted).
 */
export default function AiImportFlow({ initialType = 'opportunities', source, onClose }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(() => {
    const start = { type: initialType, url: source?.url ?? '', text: source?.text ?? '' }
    const ready = Boolean(start.url.trim() || start.text.trim())
    return { ...start, prompt: ready ? buildPrompt(start.type, start) : '', promptFor: ready ? promptSourceKey(start) : null, json: '' }
  })
  const [review, setReview] = useState(null) // { collection, values, ignored }
  const created = useRef(null)

  if (review) {
    const ReviewForm = REVIEW_FORMS[review.collection]
    return (
      <ReviewForm
        record={null}
        importReview={review}
        onSaved={(record) => {
          created.current = record
        }}
        onClose={() => {
          const record = created.current
          if (!record) {
            setReview(null)
            return
          }
          onClose()
          if (record.id) navigate(`${DETAIL_PATHS[review.collection]}/${record.id}`)
        }}
      />
    )
  }

  return (
    <AiImportModal
      draft={draft}
      fromInbox={Boolean(source)}
      onChange={(changes) => setDraft((current) => ({ ...current, ...changes }))}
      onPreview={setReview}
      onClose={onClose}
    />
  )
}
