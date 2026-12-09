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
import ReadStatusSelect from './ReadStatusSelect.jsx'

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
        <PageHeader title="Knowledge Details" />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title="Knowledge item not found"
            description="It may have been deleted, or it belongs to the other workspace."
            action={
              <Link className="btn btn--secondary btn--md" to="/knowledge">
                Back to Knowledge Library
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
        Knowledge Library
      </Link>

      <PageHeader
        title={item.title}
        description={byline || undefined}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>
              Delete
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
          <span className="source-link-label">Source link</span>
          <ExternalLink href={item.url} />
        </p>
      )}

      <div className="detail-layout detail-layout--stack">
        <section className="card detail-section" aria-labelledby="knowledge-notes">
          <h2 id="knowledge-notes" className="section-title">
            Notes
          </h2>
          <DetailList
            items={[
              { label: 'Summary', value: item.summary, wide: true },
              {
                label: 'Key takeaways',
                wide: true,
                value: item.keyTakeaways.length > 0 && <BulletList items={item.keyTakeaways} />,
              },
              { label: 'Personal notes', value: item.personalNotes, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="knowledge-related">
          <h2 id="knowledge-related" className="section-title">
            Related roles and skills
          </h2>
          <DetailList
            items={[
              { label: 'Related roles', param: 'role', items: item.relatedRoles },
              { label: 'Related skills', param: 'skill', items: item.relatedSkills },
              { label: 'Tags', param: 'tag', items: item.tags },
            ].map(({ label, param, items }) => ({
              label,
              wide: true,
              value: items.length > 0 && <LinkedTags items={items} param={param} label={label} />,
            }))}
          />
        </section>

        <LinkedRecords
          className="card detail-section"
          title="Related experience"
          addLabel="Add Related Experience"
          selectLabel="Internship or project"
          emptyText="No internships or projects linked yet. Link the experience this article informed."
          noOptionsText={
            workspace.internships.length + workspace.projects.length === 0
              ? 'There are no internships or projects yet. Add one in Experience Hub first.'
              : 'All internships and projects are already linked.'
          }
          items={getLinkedExperiences(workspace, item).map(({ collection, record }) => ({
            key: experienceKey(collection, record.id),
            href: experienceHref(collection, record.id),
            label: experienceLabel(collection, record),
            meta: [collection === 'internships' ? 'Internship' : 'Project', experiencePeriod(collection, record)]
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
        Added {formatTimestamp(item.createdAt)} · Last updated {formatTimestamp(item.updatedAt)}
      </p>

      {editing && <KnowledgeFormModal record={item} onClose={() => setEditing(false)} />}

      <DeleteRecordDialog
        open={deleting}
        collection="knowledgeItems"
        record={item}
        recordNoun="knowledge item"
        recordLabel={item.title}
        onCancel={() => setDeleting(false)}
        onDeleted={() => navigate('/knowledge', { replace: true })}
      />
    </>
  )
}
