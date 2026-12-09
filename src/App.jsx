import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import WelcomePage from './pages/WelcomePage.jsx'
import CalendarPage from './pages/calendar/CalendarPage.jsx'
import DashboardPage from './pages/dashboard/DashboardPage.jsx'
import EnterpriseEventDetailPage from './pages/events/EnterpriseEventDetailPage.jsx'
import EnterpriseEventsPage from './pages/events/EnterpriseEventsPage.jsx'
import InboxPage from './pages/inbox/InboxPage.jsx'
import ExperiencePage from './pages/experience/ExperiencePage.jsx'
import KnowledgeDetailPage from './pages/knowledge/KnowledgeDetailPage.jsx'
import KnowledgePage from './pages/knowledge/KnowledgePage.jsx'
import OpportunitiesPage from './pages/opportunities/OpportunitiesPage.jsx'
import OpportunityDetailPage from './pages/opportunities/OpportunityDetailPage.jsx'
import HelpPage from './pages/help/HelpPage.jsx'
import SettingsPage from './pages/settings/SettingsPage.jsx'
import { useWorkspace } from './state/useWorkspace.js'

/** Route table — 03_UI_Spec §3. First visit shows the welcome state (02 §A1). */
export default function App() {
  const { status } = useWorkspace()

  if (status === 'welcome') return <WelcomePage />

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="opportunities" element={<OpportunitiesPage />} />
        <Route path="opportunities/:id" element={<OpportunityDetailPage />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="knowledge/:id" element={<KnowledgeDetailPage />} />
        <Route path="experience" element={<ExperiencePage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="events" element={<EnterpriseEventsPage />} />
        <Route path="events/:id" element={<EnterpriseEventDetailPage />} />
        <Route path="inbox" element={<InboxPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
