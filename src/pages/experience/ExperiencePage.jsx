import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import PlaceholderPanel from '../PlaceholderPanel.jsx'
import ResumeLibraryTab from './ResumeLibraryTab.jsx'

/** Tab order and URL keys (03 §3.4). */
const EXPERIENCE_TABS = [
  { key: 'internships', label: 'Internships' },
  { key: 'projects', label: 'Projects' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'resumes', label: 'Resume Library' },
  { key: 'profile', label: 'Career Profile' },
]
const DEFAULT_TAB = 'internships'

export default function ExperiencePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('tab')
  // Unknown or missing ?tab= falls back to the first tab.
  const activeTab = EXPERIENCE_TABS.some((tab) => tab.key === requested) ? requested : DEFAULT_TAB

  return (
    <>
      <PageHeader
        title="Experience Hub"
        description="Internships, projects, reviews, resume versions, and career profile links."
      />
      <Tabs
        tabs={EXPERIENCE_TABS}
        activeKey={activeTab}
        idPrefix="experience"
        label="Experience sections"
        onChange={(tab) => setSearchParams(tab === DEFAULT_TAB ? {} : { tab }, { replace: true })}
      />
      <div role="tabpanel" id="experience-panel" aria-labelledby={`experience-tab-${activeTab}`} className="tab-panel">
        <ExperienceTabContent tab={activeTab} />
      </div>
    </>
  )
}

function ExperienceTabContent({ tab }) {
  switch (tab) {
    case 'resumes':
      return <ResumeLibraryTab />
    case 'reviews':
      return <PlaceholderPanel phase="P7">Interview and work reviews will appear here.</PlaceholderPanel>
    case 'projects':
      return <PlaceholderPanel phase="P6">Projects will appear here.</PlaceholderPanel>
    case 'profile':
      return <PlaceholderPanel phase="P6">Career profile links will appear here.</PlaceholderPanel>
    default:
      return <PlaceholderPanel phase="P6">Internships will appear here.</PlaceholderPanel>
  }
}
