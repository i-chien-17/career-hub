import { AlertTriangle, Download, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useWorkspace } from '../../state/useWorkspace.js'
import { useToast } from '../../state/useToast.js'
import { getLocalToday } from '../../utils/date.js'
import { downloadTextFile } from '../../utils/download.js'
import Button from '../ui/Button.jsx'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'
import { t } from '../../i18n/index.js'

const MAX_DETAILS = 10

/**
 * Shown instead of the workspace when stored data cannot be read (02 §C2, 03 §2.5).
 * Offers exactly two actions; nothing is deleted without a second confirmation.
 */
export default function DataErrorScreen() {
  const { status, active, error, getRawData, resetActiveWorkspace } = useWorkspace()
  const { showToast } = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const label = t(active === 'demo' ? 'workspace.demo' : 'workspace.personal')

  if (status === 'unavailable') {
    return (
      <section className="data-error card" aria-labelledby="data-error-title">
        <AlertTriangle className="data-error-icon" size={28} aria-hidden="true" />
        <h1 id="data-error-title" className="data-error-title">
          {t('dataError.unavailableTitle')}
        </h1>
        <p>{error?.message}</p>
        <p className="text-muted">{t('dataError.unavailableHint')}</p>
      </section>
    )
  }

  const handleDownload = () => {
    const raw = getRawData()
    if (raw === null) {
      showToast({ type: 'error', message: t('dataError.noRawData') })
      return
    }
    downloadTextFile(`career-hub-${active}-raw-${getLocalToday()}.txt`, raw)
  }

  const details = error?.errors ?? []

  return (
    <section className="data-error card" aria-labelledby="data-error-title">
      <AlertTriangle className="data-error-icon" size={28} aria-hidden="true" />
      <h1 id="data-error-title" className="data-error-title">
        {t('dataError.title', { workspace: label })}
      </h1>
      <p>{error?.message}</p>
      <p className="text-muted">{t('dataError.body')}</p>

      {details.length > 0 && (
        <details className="data-error-details">
          <summary>{t('dataError.showDetails', { count: details.length })}</summary>
          <ul>
            {details.slice(0, MAX_DETAILS).map((item, index) => (
              <li key={index}>{item.message}</li>
            ))}
          </ul>
          {details.length > MAX_DETAILS && <p className="text-muted">{t('dataError.more', { count: details.length - MAX_DETAILS })}</p>}
        </details>
      )}

      <div className="data-error-actions">
        <Button icon={Download} onClick={handleDownload}>
          {t('dataError.download')}
        </Button>
        <Button variant="danger" icon={RotateCcw} onClick={() => setConfirmOpen(true)}>
          {t('dataError.reset')}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('dataError.resetTitle', { workspace: label })}
        message={
          active === 'demo'
            ? t('dataError.resetDemoMessage')
            : t('dataError.resetPersonalMessage')
        }
        confirmLabel={t('dataError.resetConfirm')}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          resetActiveWorkspace()
        }}
      />
    </section>
  )
}
