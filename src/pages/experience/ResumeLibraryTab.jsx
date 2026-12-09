import { Briefcase, FileText, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import RecordViewModal from '../../components/workspace/RecordViewModal.jsx'
import TabSection from '../../components/workspace/TabSection.jsx'
import { OPPORTUNITY_STATUSES, STATUS_TONES, getLabel } from '../../data/schema.js'
import { useRecordDialogs } from '../../hooks/useRecordDialogs.js'
import { useSearchParamState } from '../../hooks/useSearchParamState.js'
import { getResumeUsage } from '../../selectors/experience.js'
import { opportunityLabel } from '../../selectors/opportunities.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { compareDateStrings } from '../../utils/date.js'
import { formatDate, formatTimestamp, pluralize } from '../../utils/format.js'
import ResumeVersionFormModal from './ResumeVersionFormModal.jsx'

/**
 * Resume Library (03 §3.4): the only place to edit and delete resume
 * versions (V0.2 D13 also allows creating one from the Opportunity form).
 * ?resume=<id> opens a version's view, which lists the opportunities using it.
 */
export default function ResumeLibraryTab() {
  const { workspace } = useWorkspace()
  const [viewId, setViewId] = useSearchParamState('resume')
  const dialogs = useRecordDialogs('resumeVersions', { view: { id: viewId, setId: setViewId } })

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
    {
      key: 'name',
      header: 'Version name',
      primary: true,
      render: (r) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(r)}>
          {r.name}
        </button>
      ),
    },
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
      render: (r) => (
        <RowActions recordLabel={r.name} onView={() => dialogs.openView(r)} onEdit={() => dialogs.openEdit(r)} onDelete={() => dialogs.openDelete(r)} />
      ),
    },
  ]

  const viewing = dialogs.viewing

  return (
    <TabSection
      title="Resume Library"
      description="Keep track of resume versions and which applications used them."
      addLabel="Add Resume Version"
      onAdd={dialogs.openCreate}
    >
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
              <Button variant="primary" icon={Plus} onClick={dialogs.openCreate}>
                Add Resume Version
              </Button>
            }
          />
        }
      />

      <RecordViewModal
        record={viewing}
        title={viewing?.name}
        description={viewing ? [viewing.targetRole, viewing.updatedDate && `Revised ${formatDate(viewing.updatedDate)}`].filter(Boolean).join(' · ') : undefined}
        onClose={dialogs.closeView}
        onEdit={dialogs.openEdit}
        onDelete={dialogs.openDelete}
      >
        {viewing && <ResumeDetails resume={viewing} opportunities={getResumeUsage(workspace.opportunities, viewing.id)} />}
      </RecordViewModal>

      {dialogs.formOpen && <ResumeVersionFormModal record={dialogs.formRecord} onClose={dialogs.closeForm} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="resumeVersions"
        record={dialogs.deleting}
        recordNoun="resume version"
        recordLabel={dialogs.deleting?.name}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}

function ResumeDetails({ resume, opportunities }) {
  return (
    <>
      <DetailList
        items={[
          { label: 'Target role', value: resume.targetRole },
          { label: 'Last revised', value: formatDate(resume.updatedDate) },
          { label: 'File', value: (resume.fileName || resume.externalUrl) && <ResumeFile resume={resume} /> },
          { label: 'Last updated', value: formatTimestamp(resume.updatedAt) },
          { label: 'Notes', value: resume.notes, wide: true },
        ]}
      />
      <section className="linked-records linked-records--modal" aria-labelledby="resume-usage">
        <h3 id="resume-usage" className="section-title">
          Used by {pluralize(opportunities.length, 'opportunity', 'opportunities')}
        </h3>
        {opportunities.length ? (
          <ul className="related-list">
            {opportunities.map((o) => (
              <li key={o.id}>
                <Link className="related-title" to={`/opportunities/${o.id}`}>
                  {opportunityLabel(o)}
                </Link>
                <StatusBadge label={getLabel(OPPORTUNITY_STATUSES, o.status)} tone={STATUS_TONES.opportunity[o.status]} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact icon={Briefcase} title="Not used yet" description="Select this version in an opportunity's Application section." />
        )}
      </section>
    </>
  )
}

function ResumeFile({ resume }) {
  if (!resume.fileName && !resume.externalUrl) return <span className="text-muted">—</span>
  if (resume.externalUrl) return <ExternalLink href={resume.externalUrl}>{resume.fileName || undefined}</ExternalLink>
  return resume.fileName
}
