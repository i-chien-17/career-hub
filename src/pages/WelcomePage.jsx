import { BriefcaseBusiness, FlaskConical, HardDrive, User } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import { useWorkspace } from '../state/useWorkspace.js'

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
        <h1 className="welcome-title">Your personal career workspace</h1>
        <p className="welcome-description">
          Track opportunities and applications, build a career knowledge library, record internships, projects,
          and interview reviews, and keep career dates in one calendar.
        </p>

        <div className="welcome-actions">
          <Button variant="primary" icon={User} onClick={createPersonal}>
            Create Personal Workspace
          </Button>
          <Button icon={FlaskConical} onClick={enterDemo}>
            Explore Demo
          </Button>
        </div>

        <p className="welcome-note">
          <HardDrive size={16} aria-hidden="true" />
          <span>
            Your data stays in this browser only (no account, no cloud). Other browsers or devices will not see it, and
            clearing browser data removes it — export backups regularly from Settings. The Demo workspace uses fictional
            sample data and is kept separate from your Personal data.
          </span>
        </p>
      </div>
    </main>
  )
}
