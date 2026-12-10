import { AlertTriangle, FileUp } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { parseBackup } from '../../data/backup.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import { t } from '../../i18n/index.js'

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
      setFailure({ message: t('settings.import.unreadable'), errors: [], totalErrors: 0 })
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
      setFailure({ message: t('settings.import.saveFailed', { detail: result.message }), errors: [], totalErrors: 0 })
    }
  }

  return (
    <div className="settings-action">
      <div>
        <h3 className="settings-action-title">{t('settings.import.title')}</h3>
        <p className="settings-action-text">{t('settings.import.text')}</p>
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
          {t('settings.import.choose')}
        </Button>
      </div>

      {failure && (
        <div id={errorId} className="notice notice--danger settings-import-error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <p>
              <strong>{fileName ? t('settings.import.failedNamed', { file: fileName }) : t('settings.import.failed')}</strong> {failure.message}
            </p>
            {failure.errors.length > 0 && (
              <>
                <ul className="import-error-list">
                  {failure.errors.map((message, index) => (
                    <li key={index}>{message}</li>
                  ))}
                </ul>
                {failure.totalErrors > failure.errors.length && (
                  <p>{t('settings.import.showing', { shown: failure.errors.length, total: failure.totalErrors })}</p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        title={t('settings.import.confirmTitle')}
        description={fileName ?? undefined}
        size="md"
        closeOnBackdrop={false}
        footer={
          <>
            <Button onClick={() => setPending(null)}>{t('common.cancel')}</Button>
            <Button variant="danger" onClick={confirmImport}>
              {t('settings.import.confirmButton')}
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
      <p>{t('settings.import.valid')}</p>
      <table className="summary-table">
        <thead>
          <tr>
            <th scope="col">{t('settings.import.colData')}</th>
            <th scope="col">{t('settings.import.colCurrent')}</th>
            <th scope="col">{t('settings.import.colBackup')}</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(summary.counts).map(([collection, count]) => (
            <tr key={collection}>
              <th scope="row">{t(`collections.${collection}`)}</th>
              <td>{hasCurrent ? current.counts[collection] : '—'}</td>
              <td>{count}</td>
            </tr>
          ))}
          <tr className="summary-total">
            <th scope="row">{t('settings.import.total')}</th>
            <td>{hasCurrent ? current.total : '—'}</td>
            <td>{summary.total}</td>
          </tr>
        </tbody>
      </table>
      <p className="text-muted">
        {t('settings.import.backupMeta', {
          version: summary.schemaVersion,
          updated: summary.lastUpdatedAt ? formatTimestamp(summary.lastUpdatedAt) : t('settings.import.unknown'),
        })}
      </p>
      <div className="notice notice--warning" role="note">
        <AlertTriangle size={16} aria-hidden="true" />
        <p>
          {current.status === 'ok' &&
            t('settings.import.replaceAll', {
              count: current.total,
              current: t('settings.import.recordCount', { count: current.total }),
              backup: t('settings.import.recordCount', { count: summary.total }),
            })}
          {current.status === 'missing' &&
            t('settings.import.noPersonal')}
          {current.status === 'unreadable' &&
            t('settings.import.unreadablePersonal', { detail: current.message })}{' '}
          {t('settings.import.afterImport')}
        </p>
      </div>
    </div>
  )
}
