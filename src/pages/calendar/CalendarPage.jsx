import PageHeader from '../../components/layout/PageHeader.jsx'
import PlaceholderPanel from '../PlaceholderPanel.jsx'

export default function CalendarPage() {
  return (
    <>
      <PageHeader
        title="Career Calendar"
        description="Deadlines, interviews, events, workshops, and tasks in one place."
      />
      <PlaceholderPanel phase="P8">The month view and upcoming agenda will appear here.</PlaceholderPanel>
    </>
  )
}
