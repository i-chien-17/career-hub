import { AlertTriangle, Download, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useWorkspace } from '../../state/useWorkspace.js'
import { useToast } from '../../state/useToast.js'
import { getLocalToday } from '../../utils/date.js'
import { downloadTextFile } from '../../utils/download.js'
import Button from '../ui/Button.jsx'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'

const MAX_DETAILS = 10

/**
 * Shown instead of the workspace when stored data cannot be read (02 §C2, 03 §2.5).
 * Offers exactly two actions; nothing is deleted without a second confirmation.
 */
export default function DataErrorScreen() {
  const { status, active, error, getRawData, resetActiveWorkspace } = useWorkspace()
  const { showToast } = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const label = active === 'demo' ? 'Demo' : 'Personal'

  if (status === 'unavailable') {
    return (
      <section className="data-error card" aria-labelledby="data-error-title">
        <AlertTriangle className="data-error-icon" size={28} aria-hidden="true" />
        <h1 id="data-error-title" className="data-error-title">
          Browser storage is unavailable
        </h1>
        <p>{error?.message}</p>
        <p className="text-muted">
          Career Hub stores data in this browser&apos;s LocalStorage. Allow site data for this page (or leave strict
          private mode) and reload.
        </p>
      </section>
    )
  }

  const handleDownload = () => {
    const raw = getRawData()
    if (raw === null) {
      showToast({ type: 'error', message: 'There is no stored data to download.' })
      return
    }
    downloadTextFile(`career-hub-${active}-raw-${getLocalToday()}.txt`, raw)
  }

  const details = error?.errors ?? []

  return (
    <section className="data-error card" aria-labelledby="data-error-title">
      <AlertTriangle className="data-error-icon" size={28} aria-hidden="true" />
      <h1 id="data-error-title" className="data-error-title">
        We couldn&apos;t read your {label} workspace data
      </h1>
      <p>{error?.message}</p>
      <p className="text-muted">
        The stored data has not been changed. You can download it exactly as it is (for example to fix it or keep a
        copy), or reset this workspace. You can also switch to the other workspace from the top bar.
      </p>

      {details.length > 0 && (
        <details className="data-error-details">
          <summary>
            Show details ({details.length} problem{details.length === 1 ? '' : 's'})
          </summary>
          <ul>
            {details.slice(0, MAX_DETAILS).map((item, index) => (
              <li key={index}>{item.message}</li>
            ))}
          </ul>
          {details.length > MAX_DETAILS && <p className="text-muted">…and {details.length - MAX_DETAILS} more.</p>}
        </details>
      )}

      <div className="data-error-actions">
        <Button icon={Download} onClick={handleDownload}>
          Download Raw Data
        </Button>
        <Button variant="danger" icon={RotateCcw} onClick={() => setConfirmOpen(true)}>
          Reset This Workspace
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={`Reset the ${label} workspace?`}
        message={
          active === 'demo'
            ? 'The stored Demo data will be permanently replaced with fresh sample data. Your Personal workspace is not affected.'
            : 'The stored Personal data will be permanently replaced with an empty workspace. Download the raw data first if you may need it. The Demo workspace is not affected.'
        }
        confirmLabel="Reset Workspace"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          resetActiveWorkspace()
        }}
      />
    </section>
  )
}
