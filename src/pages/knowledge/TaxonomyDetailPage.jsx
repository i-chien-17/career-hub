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
import { resourceHref } from '../../selectors/resources.js'
import { reverseLinks, taxonomyListHref } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate, formatTimestamp } from '../../utils/format.js'
import TaxonomyFormModal from './TaxonomyFormModal.jsx'
import { t } from '../../i18n/index.js'

/**
 * How a record that links to an entity is shown in its reverse-link list.
 * href: null for record types whose pages arrive in later phases (contacts);
 * they are listed by name only until then.
 */
const LINKED = {
  knowledgeItems: { label: (r) => r.title, href: (r) => `/knowledge/${r.id}` },
  opportunities: { label: (r) => `${r.position} · ${r.company}`, href: (r) => `/opportunities/${r.id}` },
  contacts: { label: (r) => r.name, href: () => null },
  coffeeChats: {
    label: (r) => [r.contactName, r.company].filter(Boolean).join(' · ') || t('taxonomy.detail.coffeeChatOn', { date: formatDate(r.meetingDate) }),
    meta: (r) => formatDate(r.meetingDate),
    href: (r) => `/coffee-chats/${r.id}`,
  },
  resources: { label: (r) => r.name, href: (r) => resourceHref(r.id) },
}

/** Industry, Company or Role details with every record linking to it (V0.4 FR-KT-13). */
export default function TaxonomyDetailPage({ collection }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const key = (name) => `taxonomy.${collection}.${name}`
  const listHref = taxonomyListHref(collection)

  const record = workspace[collection].find((r) => r.id === id)

  if (!record) {
    return (
      <>
        <PageHeader title={t(key('detailTitle'))} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t(key('notFound'))}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to={listHref}>
                {t(key('back'))}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const groups = reverseLinks(workspace, collection, record.id)
  const linkedTotal = groups.reduce((sum, group) => sum + group.records.length, 0)

  return (
    <>
      <Link className="back-link" to={listHref}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t(`taxonomy.views.${collection}`)}
      </Link>

      <PageHeader
        title={record.name}
        description={t(`records.title.${collection}`)}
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

      {record.website && (
        <p className="source-link">
          <span className="source-link-label">{t('fields.companies.website')}</span>
          <ExternalLink href={record.website} />
        </p>
      )}

      <div className="detail-layout detail-layout--stack">
        <section className="card detail-section" aria-labelledby="taxonomy-details">
          <h2 id="taxonomy-details" className="section-title">
            {t('taxonomy.detail.details')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.common.description'), value: record.description, wide: true },
              { label: t('fields.common.notes'), value: record.notes, wide: true },
              { label: t('fields.common.tags'), value: record.tags.length > 0 && <TagList tags={record.tags} />, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="taxonomy-links">
          <h2 id="taxonomy-links" className="section-title">
            {t('taxonomy.detail.linked')}
          </h2>
          {linkedTotal === 0 ? (
            <p className="text-muted">{t('taxonomy.detail.noLinks', { noun: t(`records.noun.${collection}`) })}</p>
          ) : (
            groups
              .filter((group) => group.records.length > 0)
              .map((group) => (
                <div key={group.collection} className="taxonomy-link-group">
                  <h3 className="subsection-title">
                    {t('taxonomy.detail.groupTitle', { title: t(`collections.${group.collection}`), count: group.records.length })}
                  </h3>
                  <ul className="related-list">
                    {group.records.map((linked) => {
                      const view = LINKED[group.collection]
                      const href = view.href(linked)
                      const label = view.label(linked)
                      return (
                        <li key={linked.id}>
                          {href ? (
                            <Link className="related-title" to={href}>
                              {label}
                            </Link>
                          ) : (
                            <span className="related-title">{label}</span>
                          )}
                          {view.meta && <span className="text-muted">{view.meta(linked)}</span>}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))
          )}
        </section>
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(record.createdAt), updated: formatTimestamp(record.updatedAt) })}
      </p>

      {editing && <TaxonomyFormModal collection={collection} record={record} onClose={() => setEditing(false)} />}

      <DeleteRecordDialog
        open={deleting}
        collection={collection}
        record={record}
        recordLabel={record.name}
        onCancel={() => setDeleting(false)}
        onDeleted={() => navigate(listHref, { replace: true })}
      />
    </>
  )
}
