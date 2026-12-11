import { ArrowLeft, FileSearch, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import BulletList from '../../components/ui/BulletList.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import LinkedRecords from '../../components/workspace/LinkedRecords.jsx'
import { KNOWLEDGE_CATEGORIES, getLabel } from '../../data/schema.js'
import { useKnowledgeLink } from '../../hooks/useKnowledgeLink.js'
import {
  experienceHref,
  experienceKey,
  experienceLabel,
  experiencePeriod,
  getLinkedExperiences,
  linkableExperienceOptions,
  parseExperienceKey,
} from '../../selectors/knowledgeLinks.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import KnowledgeFormModal from './KnowledgeFormModal.jsx'
import LinkedTags from './LinkedTags.jsx'
import RelatedRoleActions from './RelatedRoleActions.jsx'
import { recordsByIds, taxonomyHref } from '../../selectors/taxonomy.js'
import ReadStatusSelect from './ReadStatusSelect.jsx'
import MarkdownExportButton from '../markdownExport/MarkdownExportButton.jsx'
import { t } from '../../i18n/index.js'

export default function KnowledgeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const setLink = useKnowledgeLink()

  const item = workspace.knowledgeItems.find((k) => k.id === id)

  if (!item) {
    return (
      <>
        <PageHeader title={t('knowledge.detail.title')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('knowledge.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to="/knowledge">
                {t('knowledge.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const byline = [item.source, item.author].filter(Boolean).join(' · ')

  return (
    <>
      <Link className="back-link" to="/knowledge">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('knowledge.title')}
      </Link>

      <PageHeader
        title={item.title}
        description={byline || undefined}
        actions={
          <>
            <MarkdownExportButton collection="knowledgeItems" record={item} />
            <Button icon={Pencil} onClick={() => setEditing(true)}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="detail-summary">
        <span>{getLabel(KNOWLEDGE_CATEGORIES, item.category)}</span>
        <ReadStatusSelect item={item} />
      </div>

      {/* Source link first and prominent (03 §3.3). */}
      {item.url && (
        <p className="source-link">
          <span className="source-link-label">{t('detail.sourceLink')}</span>
          <ExternalLink href={item.url} />
        </p>
      )}

      <div className="detail-layout detail-layout--stack">
        <section className="card detail-section" aria-labelledby="knowledge-notes">
          <h2 id="knowledge-notes" className="section-title">
            {t('knowledge.detail.notes')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.knowledgeItems.summary'), value: item.summary, wide: true },
              {
                label: t('fields.knowledgeItems.keyTakeaways'),
                wide: true,
                value: item.keyTakeaways.length > 0 && <BulletList items={item.keyTakeaways} />,
              },
              { label: t('fields.knowledgeItems.personalNotes'), value: item.personalNotes, wide: true },
            ]}
          />
        </section>

        {/* V0.4 FR-KT-05–07: linked Industry, Company and Role records. */}
        <section className="card detail-section" aria-labelledby="knowledge-taxonomy">
          <div className="section-heading-row">
            <h2 id="knowledge-taxonomy" className="section-title">
              {t('taxonomy.article.section')}
            </h2>
            <Button size="sm" icon={Pencil} onClick={() => setEditing(true)}>
              {t('taxonomy.article.editLinks')}
            </Button>
          </div>
          <DetailList
            items={[
              ['industries', 'industryIds'],
              ['companies', 'companyIds'],
              ['roles', 'roleIds'],
            ].map(([collection, field]) => {
              const linked = recordsByIds(workspace, collection, item[field])
              return {
                label: t(`fields.knowledgeItems.${field}`),
                wide: true,
                value: linked.length > 0 && (
                  <ul className="tag-list" aria-label={t(`fields.knowledgeItems.${field}`)}>
                    {linked.map((record) => (
                      <li key={record.id}>
                        <Link className="tag tag--link" to={taxonomyHref(collection, record.id)}>
                          {record.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ),
              }
            })}
          />
        </section>

        <section className="card detail-section" aria-labelledby="knowledge-related">
          <h2 id="knowledge-related" className="section-title">
            {t('knowledge.form.related')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.knowledgeItems.relatedRoles'), param: 'role', items: item.relatedRoles, extra: <RelatedRoleActions item={item} /> },
              { label: t('fields.knowledgeItems.relatedSkills'), param: 'skill', items: item.relatedSkills },
              { label: t('fields.common.tags'), param: 'tag', items: item.tags },
            ].map(({ label, param, items, extra }) => ({
              label,
              wide: true,
              value: items.length > 0 && (
                <>
                  <LinkedTags items={items} param={param} label={label} />
                  {extra}
                </>
              ),
            }))}
          />
        </section>

        <LinkedRecords
          className="card detail-section"
          title={t('knowledge.detail.relatedExperience')}
          addLabel={t('knowledge.detail.addExperience')}
          selectLabel={t('knowledge.detail.selectExperience')}
          emptyText={t('knowledge.detail.noExperience')}
          noOptionsText={
            workspace.internships.length + workspace.projects.length === 0
              ? t('knowledge.detail.noExperienceYet')
              : t('knowledge.detail.allLinked')
          }
          items={getLinkedExperiences(workspace, item).map(({ collection, record }) => ({
            key: experienceKey(collection, record.id),
            href: experienceHref(collection, record.id),
            label: experienceLabel(collection, record),
            meta: [t(`records.title.${collection}`), experiencePeriod(collection, record)]
              .filter(Boolean)
              .join(' · '),
          }))}
          groups={linkableExperienceOptions(workspace, item)}
          onAdd={(value) => {
            const { collection, id: experienceId } = parseExperienceKey(value)
            return setLink(item.id, collection, experienceId, true)
          }}
          onRemove={(key) => {
            const { collection, id: experienceId } = parseExperienceKey(key)
            return setLink(item.id, collection, experienceId, false)
          }}
        />
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(item.createdAt), updated: formatTimestamp(item.updatedAt) })}
      </p>

      {editing && <KnowledgeFormModal record={item} onClose={() => setEditing(false)} />}

      <DeleteRecordDialog
        open={deleting}
        collection="knowledgeItems"
        record={item}
        recordLabel={item.title}
        onCancel={() => setDeleting(false)}
        onDeleted={() => navigate('/knowledge', { replace: true })}
      />
    </>
  )
}
