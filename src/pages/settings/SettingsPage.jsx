import { BookOpenText, Download, HardDrive, Lightbulb, RotateCcw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { downloadTextFile } from '../../utils/download.js'
import { formatTimeOfDay, formatTimestamp } from '../../utils/format.js'
import EvaluationWeights from './EvaluationWeights.jsx'
import ImportBackup from './ImportBackup.jsx'
import LanguageSettings from './LanguageSettings.jsx'

const formatWhen = (iso) => {
  if (!iso) return 'Never'
  return `${formatTimestamp(iso)}, ${formatTimeOfDay(iso)}`
}

/** Settings (03 §3.6): data management, workspaces and Demo, privacy and storage. */
export default function SettingsPage() {
  const { active, personalExists, meta, exportPersonal, switchWorkspace, createPersonal, resetDemo, resetTips } = useWorkspace()
  const { showToast } = useToast()
  const [confirmingReset, setConfirmingReset] = useState(false)
  const { hash } = useLocation()

  // Links such as "Adjust weights" point to /settings#evaluation-weights.
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    target?.closest('section')?.scrollIntoView({ block: 'start' })
  }, [hash])

  const handleExport = () => {
    const result = exportPersonal()
    if (!result.ok) {
      showToast({ type: 'error', message: result.message })
      return
    }
    downloadTextFile(result.filename, result.text, 'application/json')
    showToast({ message: `Downloaded ${result.filename}.` })
  }

  const handleSwitch = (kind) => {
    const result = switchWorkspace(kind)
    if (result.needsPersonal) createPersonal()
  }

  return (
    <>
      <PageHeader title="Settings" description="Data management, workspaces, evaluation weights, and storage information." />

      <div className="settings-sections">
        <LanguageSettings />

        <section className="card settings-section" aria-labelledby="settings-help">
          <h2 id="settings-help" className="section-title">
            <BookOpenText size={18} aria-hidden="true" />
            Help and Guide
          </h2>
          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">Usage guide</h3>
              <p className="settings-action-text">
                What each section is for, how the Priority Score works, calendar export, and how your data is stored.
              </p>
            </div>
            <div className="settings-action-controls">
              <Link className="btn btn--secondary btn--md" to="/help">
                <BookOpenText size={16} aria-hidden="true" />
                Open Help &amp; Guide
              </Link>
            </div>
          </div>
          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">First-use tips</h3>
              <p className="settings-action-text">
                {meta.dismissedTips.length > 0
                  ? `You have closed ${meta.dismissedTips.length} ${meta.dismissedTips.length === 1 ? 'tip' : 'tips'}. Show them again on their pages.`
                  : 'Short tips appear on some pages until you close them.'}
              </p>
            </div>
            <div className="settings-action-controls">
              <Button
                icon={Lightbulb}
                disabled={meta.dismissedTips.length === 0}
                onClick={() => {
                  resetTips()
                  showToast({ message: 'Tips will be shown again.' })
                }}
              >
                Show Tips Again
              </Button>
            </div>
          </div>
        </section>

        <section className="card settings-section" aria-labelledby="settings-data">
          <h2 id="settings-data" className="section-title">
            <HardDrive size={18} aria-hidden="true" />
            Data Management
          </h2>
          <p className="settings-note">
            Export and import always use your <strong>Personal</strong> workspace, even while you are viewing Demo.
          </p>

          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">Export Personal data</h3>
              <p className="settings-action-text">
                Downloads a JSON backup of every Personal record. Last export: <strong>{formatWhen(meta.lastExportAt)}</strong>
              </p>
              {!personalExists && <p className="form-hint">Create a Personal workspace first to export it.</p>}
            </div>
            <div className="settings-action-controls">
              <Button icon={Download} onClick={handleExport} disabled={!personalExists}>
                Export Personal Data
              </Button>
            </div>
          </div>

          <ImportBackup />
          <p className="settings-meta">
            Last import: <strong>{formatWhen(meta.lastImportAt)}</strong>
          </p>
        </section>

        <section className="card settings-section" aria-labelledby="settings-workspace">
          <h2 id="settings-workspace" className="section-title">
            <RotateCcw size={18} aria-hidden="true" />
            Workspace and Demo
          </h2>

          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">Current workspace</h3>
              <p className="settings-action-text">
                You are using the <strong>{active === 'demo' ? 'Demo' : 'Personal'}</strong> workspace. Personal and Demo data are stored
                separately and never mix.
              </p>
            </div>
            <div className="settings-action-controls">
              <div className="segmented" role="group" aria-label="Workspace">
                {[
                  ['personal', 'Personal'],
                  ['demo', 'Demo'],
                ].map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    className="segmented-option segmented-button"
                    aria-pressed={active === kind}
                    onClick={() => handleSwitch(kind)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {!personalExists && <p className="form-hint">Choosing Personal creates an empty Personal workspace.</p>}

          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">Reset Demo data</h3>
              <p className="settings-action-text">
                Restores the original sample data. Your Personal workspace is not affected.
              </p>
            </div>
            <div className="settings-action-controls">
              <Button icon={RotateCcw} onClick={() => setConfirmingReset(true)}>
                Reset Demo Data
              </Button>
            </div>
          </div>
        </section>

        <EvaluationWeights />

        <section className="card settings-section" aria-labelledby="settings-privacy">
          <h2 id="settings-privacy" className="section-title">
            <ShieldCheck size={18} aria-hidden="true" />
            Privacy and Storage
          </h2>
          <ul className="settings-list">
            <li>Career Hub stores your data only in this browser’s LocalStorage. There is no account, server, or cloud sync, and nothing is sent anywhere.</li>
            <li>Clearing browsing data, using private/incognito mode, or switching to another browser or device can remove your data or make it unavailable.</li>
            <li>Export a JSON backup regularly and keep it somewhere safe. You can import it later in this or another browser.</li>
          </ul>
        </section>
      </div>

      <ConfirmDialog
        open={confirmingReset}
        title="Reset Demo data?"
        message="All changes in the Demo workspace will be replaced with the original sample data. Your Personal workspace is not affected."
        confirmLabel="Reset Demo Data"
        onCancel={() => setConfirmingReset(false)}
        onConfirm={() => {
          resetDemo()
          setConfirmingReset(false)
        }}
      />
    </>
  )
}
