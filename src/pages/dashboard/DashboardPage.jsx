import PageHeader from '../../components/layout/PageHeader.jsx'
import { COLLECTIONS } from '../../data/schema.js'
import { fieldLabel } from '../../data/validators.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import PlaceholderPanel from '../PlaceholderPanel.jsx'

export default function DashboardPage() {
  const { active, workspace } = useWorkspace()

  return (
    <>
      <PageHeader
        title="Welcome back"
        description="An overview of your applications, deadlines, and recent career records."
      />
      <PlaceholderPanel phase="P9">
        Summary metrics, upcoming and overdue deadlines, and recent records will appear here.
      </PlaceholderPanel>

      {/* TEMPORARY (P3 verification aid, replaced in P9): record counts of the active workspace. */}
      <section className="card" style={{ marginTop: 20 }} aria-labelledby="workspace-summary">
        <h2 id="workspace-summary" style={{ fontSize: 'var(--font-size-md)', marginBottom: 12 }}>
          {active === 'demo' ? 'Demo' : 'Personal'} workspace contents
        </h2>
        <ul style={{ margin: 0, paddingLeft: 20, columns: 2 }}>
          {COLLECTIONS.map((collection) => (
            <li key={collection}>
              {fieldLabel(collection)}: {workspace[collection].length}
            </li>
          ))}
        </ul>
        <p className="text-muted" style={{ marginTop: 12, fontSize: 'var(--font-size-sm)' }}>
          Last saved: {workspace.lastUpdatedAt ? new Date(workspace.lastUpdatedAt).toLocaleString('en-US') : '—'}
        </p>
      </section>
    </>
  )
}
