import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import WelcomePage from './pages/WelcomePage.jsx'
import DashboardPage from './pages/dashboard/DashboardPage.jsx'
import { useWorkspace } from './state/useWorkspace.js'

// Dashboard (the landing page) and the welcome screen load with the app; every
// other page is fetched when first opened (code splitting, V0.2 P9).
const CalendarPage = lazy(() => import('./pages/calendar/CalendarPage.jsx'))
const EnterpriseEventDetailPage = lazy(() => import('./pages/events/EnterpriseEventDetailPage.jsx'))
const EnterpriseEventsPage = lazy(() => import('./pages/events/EnterpriseEventsPage.jsx'))
const CoffeeChatDetailPage = lazy(() => import('./pages/coffeeChats/CoffeeChatDetailPage.jsx'))
const CoffeeChatsPage = lazy(() => import('./pages/coffeeChats/CoffeeChatsPage.jsx'))
const ExperiencePage = lazy(() => import('./pages/experience/ExperiencePage.jsx'))
const HelpPage = lazy(() => import('./pages/help/HelpPage.jsx'))
const InboxPage = lazy(() => import('./pages/inbox/InboxPage.jsx'))
const KnowledgeDetailPage = lazy(() => import('./pages/knowledge/KnowledgeDetailPage.jsx'))
const KnowledgePage = lazy(() => import('./pages/knowledge/KnowledgePage.jsx'))
const TaxonomyPage = lazy(() => import('./pages/knowledge/TaxonomyPage.jsx'))
const TaxonomyDetailPage = lazy(() => import('./pages/knowledge/TaxonomyDetailPage.jsx'))
const ContactsPage = lazy(() => import('./pages/contacts/ContactsPage.jsx'))
const ContactDetailPage = lazy(() => import('./pages/contacts/ContactDetailPage.jsx'))
const InterviewPrepPage = lazy(() => import('./pages/interviewPrep/InterviewPrepPage.jsx'))
const InterviewPrepDetailPage = lazy(() => import('./pages/interviewPrep/InterviewPrepDetailPage.jsx'))
const ResourcesPage = lazy(() => import('./pages/resources/ResourcesPage.jsx'))
const ResourceDetailPage = lazy(() => import('./pages/resources/ResourceDetailPage.jsx'))
const OpportunitiesPage = lazy(() => import('./pages/opportunities/OpportunitiesPage.jsx'))
const GoalDetailPage = lazy(() => import('./pages/roadmap/GoalDetailPage.jsx'))
const RoadmapPage = lazy(() => import('./pages/roadmap/RoadmapPage.jsx'))
const OpportunityDetailPage = lazy(() => import('./pages/opportunities/OpportunityDetailPage.jsx'))
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage.jsx'))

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
        <Route path="interview-prep" element={<InterviewPrepPage />} />
        <Route path="interview-prep/:id" element={<InterviewPrepDetailPage />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="knowledge/:id" element={<KnowledgeDetailPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="contacts/:id" element={<ContactDetailPage />} />
        <Route path="resources" element={<ResourcesPage />} />
        <Route path="resources/:id" element={<ResourceDetailPage />} />
        {/* V0.4 F01: Industries, Companies, Roles inside the Knowledge Library (static segments win over :id). */}
        {['industries', 'companies', 'roles'].map((collection) => [
          <Route key={collection} path={`knowledge/${collection}`} element={<TaxonomyPage key={collection} collection={collection} />} />,
          <Route key={`${collection}-detail`} path={`knowledge/${collection}/:id`} element={<TaxonomyDetailPage key={collection} collection={collection} />} />,
        ])}
        <Route path="experience" element={<ExperiencePage />} />
        <Route path="coffee-chats" element={<CoffeeChatsPage />} />
        <Route path="coffee-chats/:id" element={<CoffeeChatDetailPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="events" element={<EnterpriseEventsPage />} />
        <Route path="events/:id" element={<EnterpriseEventDetailPage />} />
        <Route path="inbox" element={<InboxPage />} />
        <Route path="roadmap" element={<RoadmapPage />} />
        <Route path="roadmap/:id" element={<GoalDetailPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
