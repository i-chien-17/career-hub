import PageHeader from '../../components/layout/PageHeader.jsx'
import PlaceholderPanel from '../PlaceholderPanel.jsx'

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Data management, workspaces, and storage information."
      />
      <PlaceholderPanel phase="P10">Export, import, Demo reset, and storage information will appear here.</PlaceholderPanel>
    </>
  )
}
