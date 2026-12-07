import { Link, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import PlaceholderPanel from '../PlaceholderPanel.jsx'

export default function OpportunityDetailPage() {
  const { id } = useParams()
  return (
    <>
      <PageHeader title="Opportunity Details" description={`Record ID: ${id}`} />
      <PlaceholderPanel phase="P4">
        Opportunity details will appear here. <Link to="/opportunities">Back to Opportunities</Link>
      </PlaceholderPanel>
    </>
  )
}
