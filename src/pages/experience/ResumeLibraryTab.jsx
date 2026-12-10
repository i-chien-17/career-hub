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
import { formatDate, formatTimestamp } from '../../utils/format.js'
import ResumeVersionFormModal from './ResumeVersionFormModal.jsx'
import { t } from '../../i18n/index.js'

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
      header: t('fields.resumeVersions.name'),
      primary: true,
      render: (r) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(r)}>
          {r.name}
        </button>
      ),
    },
    { key: 'targetRole', header: t('fields.resumeVersions.targetRole') },
    { key: 'updatedDate', header: t('resumes.lastRevised'), render: (r) => formatDate(r.updatedDate) || <span className="text-muted">—</span> },
    { key: 'file', header: t('resumes.file'), render: (r) => <ResumeFile resume={r} /> },
    {
      key: 'notes',
      header: t('fields.common.notes'),
      render: (r) => (r.notes ? <span className="cell-clamp">{r.notes}</span> : <span className="text-muted">—</span>),
    },
    {
      key: 'usage',
      header: t('resumes.usedBy'),
      render: (r) =>
        usage[r.id] ? (
          t('records.count.opportunities', { count: usage[r.id] })
        ) : (
          <span className="text-muted">{t('resumes.notUsed')}</span>
        ),
    },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (r) => (
        <RowActions recordLabel={r.name} onView={() => dialogs.openView(r)} onEdit={() => dialogs.openEdit(r)} onDelete={() => dialogs.openDelete(r)} />
      ),
    },
  ]

  const viewing = dialogs.viewing

  return (
    <TabSection
      title={t('experience.tabs.resumes')}
      description={t('resumes.description')}
      addLabel={t('resumes.add')}
      onAdd={dialogs.openCreate}
    >
      <RecordList
        columns={columns}
        rows={rows}
        caption={t('resumes.caption')}
        emptyState={
          <EmptyState
            icon={FileText}
            title={t('resumes.emptyTitle')}
            description={t('resumes.emptyText')}
            action={
              <Button variant="primary" icon={Plus} onClick={dialogs.openCreate}>
                {t('resumes.add')}
              </Button>
            }
          />
        }
      />

      <RecordViewModal
        record={viewing}
        title={viewing?.name}
        description={viewing ? [viewing.targetRole, viewing.updatedDate && t('resumes.revised', { date: formatDate(viewing.updatedDate) })].filter(Boolean).join(' · ') : undefined}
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
          { label: t('fields.resumeVersions.targetRole'), value: resume.targetRole },
          { label: t('resumes.lastRevised'), value: formatDate(resume.updatedDate) },
          { label: t('resumes.file'), value: (resume.fileName || resume.externalUrl) && <ResumeFile resume={resume} /> },
          { label: t('listPage.columns.lastUpdated'), value: formatTimestamp(resume.updatedAt) },
          { label: t('fields.common.notes'), value: resume.notes, wide: true },
        ]}
      />
      <section className="linked-records linked-records--modal" aria-labelledby="resume-usage">
        <h3 id="resume-usage" className="section-title">
          {t('resumes.usedByCount', { count: opportunities.length })}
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
          <EmptyState compact icon={Briefcase} title={t('resumes.notUsedTitle')} description={t('resumes.notUsedText')} />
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
