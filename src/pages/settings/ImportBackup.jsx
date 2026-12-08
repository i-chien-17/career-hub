import { AlertTriangle, FileUp } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { parseBackup } from '../../data/backup.js'
import { fieldLabel } from '../../data/validators.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp, pluralize } from '../../utils/format.js'

/**
 * Import a JSON backup into the Personal workspace (02 §A7):
 * validate the whole file → show summary + replace warning → write only
 * after confirmation. Invalid files show the reasons and change nothing.
 */
export default function ImportBackup() {
  const { importPersonal, getPersonalSummary } = useWorkspace()
  const inputRef = useRef(null)
  const errorId = useId()
  const [fileName, setFileName] = useState(null)
  const [failure, setFailure] = useState(null) // { message, errors, totalErrors }
  // { workspace, summary, current } — current: Personal counts read when the file was validated
  const [pending, setPending] = useState(null)

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = '' // allow choosing the same file again
    if (!file) return
    setFileName(file.name)
    setFailure(null)
    let text
    try {
      text = await file.text()
    } catch {
      setFailure({ message: 'The file could not be read.', errors: [], totalErrors: 0 })
      return
    }
    const result = parseBackup(text)
    // Personal counts come from storage, so they are shown even while Demo is active.
    if (result.ok) setPending({ workspace: result.workspace, summary: result.summary, current: getPersonalSummary() })
    else setFailure(result)
  }

  const confirmImport = () => {
    const result = importPersonal(pending.workspace)
    if (result.ok) {
      setPending(null)
      setFileName(null)
    } else {
      setPending(null)
      setFailure({ message: `The data could not be saved: ${result.message} Nothing was changed.`, errors: [], totalErrors: 0 })
    }
  }

  return (
    <div className="settings-action">
      <div>
        <h3 className="settings-action-title">Import JSON backup</h3>
        <p className="settings-action-text">
          Replaces all data in the Personal workspace with the backup. The file is checked first; nothing changes unless it is valid and you confirm.
        </p>
      </div>
      <div className="settings-action-controls">
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleFile}
        />
        <Button icon={FileUp} onClick={() => inputRef.current?.click()} aria-describedby={failure ? errorId : undefined}>
          Choose Backup File
        </Button>
      </div>

      {failure && (
        <div id={errorId} className="notice notice--danger settings-import-error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <p>
              <strong>{fileName ? `Could not import “${fileName}”.` : 'Could not import the file.'}</strong> {failure.message}
            </p>
            {failure.errors.length > 0 && (
              <>
                <ul className="import-error-list">
                  {failure.errors.map((message, index) => (
                    <li key={index}>{message}</li>
                  ))}
                </ul>
                {failure.totalErrors > failure.errors.length && (
                  <p>
                    Showing {failure.errors.length} of {failure.totalErrors} problems.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        title="Replace Personal data?"
        description={fileName ?? undefined}
        size="md"
        closeOnBackdrop={false}
        footer={
          <>
            <Button onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmImport}>
              Replace Personal Data
            </Button>
          </>
        }
      >
        {pending && <ImportComparison summary={pending.summary} current={pending.current} />}
      </Modal>
    </div>
  )
}

/**
 * Current Personal data next to the backup, per collection, so the user sees
 * exactly what will be replaced (02 §A7 step 4).
 */
function ImportComparison({ summary, current }) {
  const hasCurrent = current.status === 'ok'
  return (
    <div className="import-summary">
      <p>The backup is valid. Importing it replaces the Personal workspace as follows:</p>
      <table className="summary-table">
        <thead>
          <tr>
            <th scope="col">Data</th>
            <th scope="col">Current Personal</th>
            <th scope="col">Backup</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(summary.counts).map(([collection, count]) => (
            <tr key={collection}>
              <th scope="row">{fieldLabel(collection)}</th>
              <td>{hasCurrent ? current.counts[collection] : '—'}</td>
              <td>{count}</td>
            </tr>
          ))}
          <tr className="summary-total">
            <th scope="row">Total</th>
            <td>{hasCurrent ? current.total : '—'}</td>
            <td>{summary.total}</td>
          </tr>
        </tbody>
      </table>
      <p className="text-muted">
        Backup: schema version {summary.schemaVersion} · last updated {summary.lastUpdatedAt ? formatTimestamp(summary.lastUpdatedAt) : 'unknown'}
      </p>
      <div className="notice notice--warning" role="note">
        <AlertTriangle size={16} aria-hidden="true" />
        <p>
          {current.status === 'ok' &&
            `All ${pluralize(current.total, 'record')} currently in Personal will be permanently replaced by the ${pluralize(summary.total, 'record')} in this backup. This cannot be undone — export a backup first if you may need the current data.`}
          {current.status === 'missing' &&
            'There is no existing Personal data: no Personal workspace exists yet. A Personal workspace will be created from this backup.'}
          {current.status === 'unreadable' &&
            `${current.message} Whatever is stored there now will be permanently replaced by this backup.`}{' '}
          Demo data is not affected. You will be switched to the Personal workspace.
        </p>
      </div>
    </div>
  )
}
