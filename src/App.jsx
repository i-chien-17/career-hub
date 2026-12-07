import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import CalendarPage from './pages/calendar/CalendarPage.jsx'
import DashboardPage from './pages/dashboard/DashboardPage.jsx'
import ExperiencePage from './pages/experience/ExperiencePage.jsx'
import KnowledgeDetailPage from './pages/knowledge/KnowledgeDetailPage.jsx'
import KnowledgePage from './pages/knowledge/KnowledgePage.jsx'
import OpportunitiesPage from './pages/opportunities/OpportunitiesPage.jsx'
import OpportunityDetailPage from './pages/opportunities/OpportunityDetailPage.jsx'
import SettingsPage from './pages/settings/SettingsPage.jsx'

// TEMPORARY (P2): component preview, development builds only; removed before P3 ends.
// `import.meta.env.DEV` is false in production, so this import is dropped from the bundle.
const ComponentPreviewPage = import.meta.env.DEV
  ? lazy(() => import('./pages/dev/ComponentPreviewPage.jsx'))
  : null

/** Route table — 03_UI_Spec §3 and P1 checklist. */
export default function App() {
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
        <Route path="settings" element={<SettingsPage />} />
        {ComponentPreviewPage && (
          <Route
            path="dev/components"
            element={
              <Suspense fallback={null}>
                <ComponentPreviewPage />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
