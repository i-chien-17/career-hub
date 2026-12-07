import { Link } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader.jsx'

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" description="The page you are looking for does not exist." />
      <p>
        <Link to="/">Go to Dashboard</Link>
      </p>
    </>
  )
}
