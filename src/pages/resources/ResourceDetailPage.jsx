import { ArrowLeft, FileSearch, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import TagList from '../../components/ui/TagList.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { RESOURCE_CATEGORIES, getLabel } from '../../data/schema.js'
import { RESOURCE_ENTITY_FILTERS } from '../../selectors/resources.js'
import { recordsByIds, taxonomyHref } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import ResourceFormModal from './ResourceFormModal.jsx'
import { t } from '../../i18n/index.js'

const LIST_HREF = '/resources'

/** Resource details with its linked industries, companies and roles (V0.4 FR-RD-01, FR-RD-04). */
export default function ResourceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const record = workspace.resources.find((r) => r.id === id)

  if (!record) {
    return (
      <>
        <PageHeader title={t('pageTitles.resourceDetails')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('resources.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to={LIST_HREF}>
                {t('resources.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const groups = RESOURCE_ENTITY_FILTERS.map(({ collection, field }) => ({
    collection,
    field,
    records: recordsByIds(workspace, collection, record[field]),
  }))
  const linkedTotal = groups.reduce((sum, group) => sum + group.records.length, 0)

  return (
    <>
      <Link className="back-link" to={LIST_HREF}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('resources.title')}
      </Link>

      <PageHeader
        title={record.name}
        description={getLabel(RESOURCE_CATEGORIES, record.category)}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setEditing(true)}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <p className="source-link">
        <span className="source-link-label">{t('resources.detail.website')}</span>
        <ExternalLink href={record.url} />
      </p>

      <div className="detail-layout detail-layout--stack">
        <section className="card detail-section" aria-labelledby="resource-details">
          <h2 id="resource-details" className="section-title">
            {t('resources.detail.details')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.resources.category'), value: getLabel(RESOURCE_CATEGORIES, record.category) },
              { label: t('fields.common.description'), value: record.description, wide: true },
              { label: t('fields.common.notes'), value: record.notes, wide: true },
              { label: t('fields.common.tags'), value: record.tags.length > 0 && <TagList tags={record.tags} />, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="resource-links">
          <h2 id="resource-links" className="section-title">
            {t('resources.detail.links')}
          </h2>
          {linkedTotal === 0 ? (
            <p className="text-muted">{t('resources.detail.noLinks')}</p>
          ) : (
            groups
              .filter((group) => group.records.length > 0)
              .map((group) => (
                <div key={group.collection} className="taxonomy-link-group">
                  <h3 className="subsection-title">
                    {t('taxonomy.detail.groupTitle', { title: t(`fields.resources.${group.field}`), count: group.records.length })}
                  </h3>
                  <ul className="related-list">
                    {group.records.map((entity) => (
                      <li key={entity.id}>
                        <Link className="related-title" to={taxonomyHref(group.collection, entity.id)}>
                          {entity.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
          )}
        </section>
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(record.createdAt), updated: formatTimestamp(record.updatedAt) })}
      </p>

      {editing && <ResourceFormModal record={record} onClose={() => setEditing(false)} />}

      <DeleteRecordDialog
        open={deleting}
        collection="resources"
        record={record}
        recordLabel={record.name}
        onCancel={() => setDeleting(false)}
        onDeleted={() => navigate(LIST_HREF, { replace: true })}
      />
    </>
  )
}
