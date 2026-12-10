import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import CareerProfileTab from './CareerProfileTab.jsx'
import InternshipsTab from './InternshipsTab.jsx'
import ProjectsTab from './ProjectsTab.jsx'
import ResumeLibraryTab from './ResumeLibraryTab.jsx'
import ReviewsTab from './ReviewsTab.jsx'
import { t } from '../../i18n/index.js'

/** Tab order and URL keys (03 §3.4). */
const EXPERIENCE_TABS = [
  { key: 'internships' },
  { key: 'projects' },
  { key: 'reviews' },
  { key: 'resumes' },
  { key: 'profile' },
].map((tab) => ({
  ...tab,
  get label() {
    return t(`experience.tabs.${tab.key}`)
  },
}))
const DEFAULT_TAB = 'internships'

export default function ExperiencePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('tab')
  // Unknown or missing ?tab= falls back to the first tab.
  const activeTab = EXPERIENCE_TABS.some((tab) => tab.key === requested) ? requested : DEFAULT_TAB

  return (
    <>
      <PageHeader
        title={t('experience.title')}
        description={t('experience.description')}
      />
      <Tabs
        tabs={EXPERIENCE_TABS}
        activeKey={activeTab}
        idPrefix="experience"
        label={t('experience.sections')}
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
      return <ReviewsTab />
    case 'projects':
      return <ProjectsTab />
    case 'profile':
      return <CareerProfileTab />
    default:
      return <InternshipsTab />
  }
}
