import { Link, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import PlaceholderPanel from '../PlaceholderPanel.jsx'

export default function KnowledgeDetailPage() {
  const { id } = useParams()
  return (
    <>
      <PageHeader title="Knowledge Details" description={`Record ID: ${id}`} />
      <PlaceholderPanel phase="P5">
        Knowledge item details will appear here. <Link to="/knowledge">Back to Knowledge Library</Link>
      </PlaceholderPanel>
    </>
  )
}
