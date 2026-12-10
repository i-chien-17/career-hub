import { Link } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader.jsx'
import { t } from '../i18n/index.js'

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title={t('notFoundPage.title')} description={t('notFoundPage.description')} />
      <p>
        <Link to="/">{t('notFoundPage.goToDashboard')}</Link>
      </p>
    </>
  )
}
