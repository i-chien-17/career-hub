import { BookOpenText, Download, HardDrive, Lightbulb, MessageSquareWarning, RotateCcw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import FeedbackActions from '../../components/feedback/FeedbackActions.jsx'
import { feedbackFormUrl } from '../../config/feedback.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { downloadTextFile } from '../../utils/download.js'
import { formatTimeOfDay, formatTimestamp } from '../../utils/format.js'
import EvaluationWeights from './EvaluationWeights.jsx'
import ImportBackup from './ImportBackup.jsx'
import LanguageSettings from './LanguageSettings.jsx'
import Rich from '../../i18n/Rich.jsx'
import { t } from '../../i18n/index.js'

const formatWhen = (iso) => {
  if (!iso) return t('settings.never')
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
    showToast({ message: t('settings.data.downloaded', { file: result.filename }) })
  }

  const handleSwitch = (kind) => {
    const result = switchWorkspace(kind)
    if (result.needsPersonal) createPersonal()
  }

  return (
    <>
      <PageHeader title={t('nav.items.settings')} description={t('settings.description')} />

      <div className="settings-sections">
        <LanguageSettings />

        <section className="card settings-section" aria-labelledby="settings-help">
          <h2 id="settings-help" className="section-title">
            <BookOpenText size={18} aria-hidden="true" />
            {t('settings.help.title')}
          </h2>
          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">{t('settings.help.guideTitle')}</h3>
              <p className="settings-action-text">{t('settings.help.guideText')}</p>
            </div>
            <div className="settings-action-controls">
              <Link className="btn btn--secondary btn--md" to="/help">
                <BookOpenText size={16} aria-hidden="true" />
                {t('settings.help.openGuide')}
              </Link>
            </div>
          </div>
          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">{t('settings.help.tipsTitle')}</h3>
              <p className="settings-action-text">
                {meta.dismissedTips.length > 0
                  ? t('settings.help.tipsClosed', { count: meta.dismissedTips.length })
                  : t('settings.help.tipsNone')}
              </p>
            </div>
            <div className="settings-action-controls">
              <Button
                icon={Lightbulb}
                disabled={meta.dismissedTips.length === 0}
                onClick={() => {
                  resetTips()
                  showToast({ message: t('settings.help.tipsShown') })
                }}
              >
                {t('settings.help.showTips')}
              </Button>
            </div>
          </div>
        </section>

        {/* V0.4 F09: shown only when a form address is configured (FR-DF-04/05). */}
        {feedbackFormUrl() && (
          <section className="card settings-section" aria-labelledby="settings-feedback">
            <h2 id="settings-feedback" className="section-title">
              <MessageSquareWarning size={18} aria-hidden="true" />
              {t('feedback.title')}
            </h2>
            <p className="settings-action-text">{t('feedback.text')}</p>
            <p className="settings-action-text">{t('feedback.privacy')}</p>
            <FeedbackActions />
          </section>
        )}

        <section className="card settings-section" aria-labelledby="settings-data">
          <h2 id="settings-data" className="section-title">
            <HardDrive size={18} aria-hidden="true" />
            {t('settings.data.title')}
          </h2>
          <p className="settings-note">
            <Rich text={t('settings.data.note')} values={{ personal: <strong>{t('workspace.personal')}</strong> }} />
          </p>

          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">{t('settings.data.exportTitle')}</h3>
              <p className="settings-action-text">
                <Rich text={t('settings.data.exportText')} values={{ when: <strong>{formatWhen(meta.lastExportAt)}</strong> }} />
              </p>
              {!personalExists && <p className="form-hint">{t('settings.data.exportNeedsPersonal')}</p>}
              <p className="form-hint">{t('settings.data.exportPrivacy')}</p>
            </div>
            <div className="settings-action-controls">
              <Button icon={Download} onClick={handleExport} disabled={!personalExists}>
                {t('settings.data.exportButton')}
              </Button>
            </div>
          </div>

          <ImportBackup />
          <p className="settings-meta">
            <Rich text={t('settings.data.lastImport')} values={{ when: <strong>{formatWhen(meta.lastImportAt)}</strong> }} />
          </p>
        </section>

        <section className="card settings-section" aria-labelledby="settings-workspace">
          <h2 id="settings-workspace" className="section-title">
            <RotateCcw size={18} aria-hidden="true" />
            {t('settings.workspace.title')}
          </h2>

          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">{t('settings.workspace.currentTitle')}</h3>
              <p className="settings-action-text">
                <Rich
                  text={t('settings.workspace.currentText')}
                  values={{ workspace: <strong>{t(active === 'demo' ? 'workspace.demo' : 'workspace.personal')}</strong> }}
                />
              </p>
            </div>
            <div className="settings-action-controls">
              <div className="segmented" role="group" aria-label={t('workspace.groupLabel')}>
                {['personal', 'demo'].map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className="segmented-option segmented-button"
                    aria-pressed={active === kind}
                    onClick={() => handleSwitch(kind)}
                  >
                    {t(`workspace.${kind}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {!personalExists && <p className="form-hint">{t('settings.workspace.personalWillBeCreated')}</p>}

          <div className="settings-action">
            <div>
              <h3 className="settings-action-title">{t('settings.workspace.resetTitle')}</h3>
              <p className="settings-action-text">{t('settings.workspace.resetText')}</p>
            </div>
            <div className="settings-action-controls">
              <Button icon={RotateCcw} onClick={() => setConfirmingReset(true)}>
                {t('settings.workspace.resetButton')}
              </Button>
            </div>
          </div>
        </section>

        <EvaluationWeights />

        <section className="card settings-section" aria-labelledby="settings-privacy">
          <h2 id="settings-privacy" className="section-title">
            <ShieldCheck size={18} aria-hidden="true" />
            {t('settings.privacy.title')}
          </h2>
          <ul className="settings-list">
            <li>{t('settings.privacy.items.local')}</li>
            <li>{t('settings.privacy.items.risk')}</li>
            <li>{t('settings.privacy.items.backup')}</li>
          </ul>
        </section>
      </div>

      <ConfirmDialog
        open={confirmingReset}
        title={t('settings.workspace.resetConfirmTitle')}
        message={t('settings.workspace.resetConfirmMessage')}
        confirmLabel={t('settings.workspace.resetButton')}
        onCancel={() => setConfirmingReset(false)}
        onConfirm={() => {
          resetDemo()
          setConfirmingReset(false)
        }}
      />
    </>
  )
}
