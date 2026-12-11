import { Check } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { appendText } from '../../data/promptBuilder.js'
import { collectionFieldLabel } from '../../data/validators.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { useToast } from '../../state/useToast.js'
import { t } from '../../i18n/index.js'

/**
 * FR-AI-08: shows the field's full text after appending an AI answer. The
 * current text is kept exactly and the answer goes after it; an empty field
 * takes the answer. There is no replace. On confirm the latest saved value is
 * read again, so edits made meanwhile are not lost.
 */
export default function AppendPreviewModal({ collection, record, field, addition, onBack, onDone }) {
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const latest = workspace[collection].find((r) => r.id === record.id) ?? null
  const current = latest?.[field] ?? ''
  const hasCurrent = Boolean(String(current).trim())
  const label = collectionFieldLabel(collection, field)

  const confirm = () => {
    if (!latest) {
      showToast({ type: 'error', message: t('aiPrompt.append.gone') })
      onDone()
      return
    }
    const result = updateRecord(collection, latest.id, { [field]: appendText(latest[field], addition) })
    if (!result.ok) {
      if (result.notFound) {
        showToast({ type: 'error', message: t('aiPrompt.append.gone') })
        onDone()
      }
      return // a failed write already shows a toast; the preview stays
    }
    showToast({ message: t('aiPrompt.append.saved', { field: label }) })
    onDone()
  }

  return (
    <Modal
      open
      size="lg"
      title={t('aiPrompt.append.title', { field: label })}
      description={hasCurrent ? t('aiPrompt.append.intro') : t('aiPrompt.append.emptyField')}
      onClose={onBack}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onBack}>{t('aiPrompt.append.back')}</Button>
          <Button variant="primary" icon={Check} onClick={confirm}>
            {t('aiPrompt.append.confirm')}
          </Button>
        </>
      }
    >
      <div className="append-preview" aria-label={t('aiPrompt.append.title', { field: label })}>
        {hasCurrent && (
          <>
            <p className="append-preview-label">{t('aiPrompt.append.current')}</p>
            <pre className="append-preview-current">{current}</pre>
          </>
        )}
        <p className="append-preview-label">{t('aiPrompt.append.added')}</p>
        <pre className="append-preview-added">{addition.trim()}</pre>
      </div>
    </Modal>
  )
}
