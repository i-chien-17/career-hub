import { FileText, Plus } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { useWorkspace } from '../../state/useWorkspace.js'
import { compareDateStrings } from '../../utils/date.js'
import { formatDate, pluralize } from '../../utils/format.js'
import ResumeVersionFormModal from './ResumeVersionFormModal.jsx'

/**
 * Resume Library (03 §3.4): the only place to create, edit, and delete
 * resume versions. Opportunities only select one.
 */
export default function ResumeLibraryTab() {
  const { workspace } = useWorkspace()
  const [formRecord, setFormRecord] = useState(undefined) // undefined: closed, null: new
  const [deleting, setDeleting] = useState(null)

  const usage = {}
  for (const opportunity of workspace.opportunities) {
    if (opportunity.resumeVersionId) usage[opportunity.resumeVersionId] = (usage[opportunity.resumeVersionId] ?? 0) + 1
  }

  // Most recently revised first; undated versions last, then by name.
  const rows = [...workspace.resumeVersions].sort((a, b) => {
    if (a.updatedDate && b.updatedDate) return compareDateStrings(b.updatedDate, a.updatedDate) || a.name.localeCompare(b.name)
    if (a.updatedDate) return -1
    if (b.updatedDate) return 1
    return a.name.localeCompare(b.name)
  })

  const columns = [
    { key: 'name', header: 'Version name', primary: true },
    { key: 'targetRole', header: 'Target role' },
    { key: 'updatedDate', header: 'Last revised', render: (r) => formatDate(r.updatedDate) || <span className="text-muted">—</span> },
    { key: 'file', header: 'File', render: (r) => <ResumeFile resume={r} /> },
    {
      key: 'notes',
      header: 'Notes',
      render: (r) => (r.notes ? <span className="cell-clamp">{r.notes}</span> : <span className="text-muted">—</span>),
    },
    {
      key: 'usage',
      header: 'Used by',
      render: (r) => (usage[r.id] ? pluralize(usage[r.id], 'opportunity', 'opportunities') : <span className="text-muted">Not used</span>),
    },
    {
      key: 'actions',
      header: 'Actions',
      actions: true,
      render: (r) => <RowActions recordLabel={r.name} onEdit={() => setFormRecord(r)} onDelete={() => setDeleting(r)} />,
    },
  ]

  return (
    <section aria-labelledby="resume-library-title">
      <div className="section-header">
        <div>
          <h2 id="resume-library-title" className="section-title">
            Resume Library
          </h2>
          <p className="section-description">Keep track of resume versions and which applications used them.</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
          Add Resume Version
        </Button>
      </div>

      <RecordList
        columns={columns}
        rows={rows}
        caption="Resume versions"
        emptyState={
          <EmptyState
            icon={FileText}
            title="No resume versions yet"
            description="Add a version to select it when you apply for an opportunity."
            action={
              <Button variant="primary" icon={Plus} onClick={() => setFormRecord(null)}>
                Add Resume Version
              </Button>
            }
          />
        }
      />

      {formRecord !== undefined && <ResumeVersionFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="resumeVersions"
        record={deleting}
        recordNoun="resume version"
        recordLabel={deleting?.name}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </section>
  )
}

function ResumeFile({ resume }) {
  if (!resume.fileName && !resume.externalUrl) return <span className="text-muted">—</span>
  if (resume.externalUrl) return <ExternalLink href={resume.externalUrl}>{resume.fileName || undefined}</ExternalLink>
  return resume.fileName
}
