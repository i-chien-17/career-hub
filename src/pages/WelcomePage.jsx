import { BriefcaseBusiness, FlaskConical, HardDrive, User } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import { useWorkspace } from '../state/useWorkspace.js'
import { t } from '../i18n/index.js'

/**
 * First-visit welcome (02 §A1, 03 §2.4): shown when no Personal workspace
 * exists and no workspace has been selected.
 */
export default function WelcomePage() {
  const { createPersonal, enterDemo } = useWorkspace()

  return (
    <main className="welcome">
      <div className="welcome-card">
        <div className="welcome-brand">
          <BriefcaseBusiness size={28} aria-hidden="true" />
          <span>Career Hub</span>
        </div>
        <h1 className="welcome-title">{t('welcome.title')}</h1>
        <p className="welcome-description">{t('welcome.description')}</p>

        <div className="welcome-actions">
          <Button variant="primary" icon={User} onClick={createPersonal}>
            {t('welcome.createPersonal')}
          </Button>
          <Button icon={FlaskConical} onClick={enterDemo}>
            {t('welcome.exploreDemo')}
          </Button>
        </div>

        <p className="welcome-note">
          <HardDrive size={16} aria-hidden="true" />
          <span>{t('welcome.note')}</span>
        </p>
      </div>
    </main>
  )
}
