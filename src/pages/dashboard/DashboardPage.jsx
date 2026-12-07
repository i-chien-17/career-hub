import PageHeader from '../../components/layout/PageHeader.jsx'
import PlaceholderPanel from '../PlaceholderPanel.jsx'

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Welcome back"
        description="An overview of your applications, deadlines, and recent career records."
      />
      <PlaceholderPanel phase="P9">Summary metrics, upcoming and overdue deadlines, and recent records will appear here.</PlaceholderPanel>
    </>
  )
}
