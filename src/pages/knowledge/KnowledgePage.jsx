import PageHeader from '../../components/layout/PageHeader.jsx'
import PlaceholderPanel from '../PlaceholderPanel.jsx'

export default function KnowledgePage() {
  return (
    <>
      <PageHeader
        title="Knowledge Library"
        description="Build your personal career knowledge base."
      />
      <PlaceholderPanel phase="P5">Saved articles, research, and notes will appear here.</PlaceholderPanel>
    </>
  )
}
