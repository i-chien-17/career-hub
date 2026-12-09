import { Building2 } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import BulletList from '../../components/ui/BulletList.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import TagList from '../../components/ui/TagList.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import RecordViewModal from '../../components/workspace/RecordViewModal.jsx'
import TabSection from '../../components/workspace/TabSection.jsx'
import { useRecordDialogs } from '../../hooks/useRecordDialogs.js'
import { useSearchParamState } from '../../hooks/useSearchParamState.js'
import { formatPeriod, mergeUnique, sortByPeriod } from '../../selectors/experience.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import InternshipFormModal from './InternshipFormModal.jsx'
import RelatedKnowledge from './RelatedKnowledge.jsx'

const label = (i) => `${i.company} · ${i.position}`

export default function InternshipsTab() {
  const { workspace } = useWorkspace()
  const [viewId, setViewId] = useSearchParamState('internship')
  const dialogs = useRecordDialogs('internships', { view: { id: viewId, setId: setViewId } })
  const rows = sortByPeriod(workspace.internships)

  const columns = [
    {
      key: 'company',
      header: 'Company and position',
      primary: true,
      render: (i) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(i)}>
          <span>{i.company}</span>
          <span className="record-subtitle">{i.position}</span>
        </button>
      ),
    },
    { key: 'period', header: 'Period', render: (i) => formatPeriod(i.startDate, i.endDate) || <span className="text-muted">—</span> },
    {
      key: 'skills',
      header: 'Key tools / skills',
      render: (i) => {
        // Tools and skills combined, duplicates removed (case-insensitive).
        const keywords = mergeUnique(i.tools, i.skills)
        return keywords.length ? <TagList tags={keywords} max={4} label={`Tools and skills for ${label(i)}`} /> : <span className="text-muted">—</span>
      },
    },
    { key: 'updatedAt', header: 'Last updated', render: (i) => formatTimestamp(i.updatedAt) },
    {
      key: 'actions',
      header: 'Actions',
      actions: true,
      render: (i) => (
        <RowActions recordLabel={label(i)} onView={() => dialogs.openView(i)} onEdit={() => dialogs.openEdit(i)} onDelete={() => dialogs.openDelete(i)} />
      ),
    },
  ]

  const viewing = dialogs.viewing

  return (
    <TabSection
      title="Internships"
      description="Record what you did, learned, and achieved in each internship."
      addLabel="Add Internship"
      onAdd={dialogs.openCreate}
    >
      <RecordList
        columns={columns}
        rows={rows}
        caption="Internships"
        emptyState={
          <EmptyState
            icon={Building2}
            title="No internships yet"
            description="Add an internship to keep its responsibilities, skills, and outcomes in one place."
            action={
              <Button variant="primary" onClick={dialogs.openCreate}>
                Add Internship
              </Button>
            }
          />
        }
      />

      <RecordViewModal
        record={viewing}
        title={viewing?.company}
        description={viewing ? [viewing.position, formatPeriod(viewing.startDate, viewing.endDate)].filter(Boolean).join(' · ') : undefined}
        onClose={dialogs.closeView}
        onEdit={dialogs.openEdit}
        onDelete={dialogs.openDelete}
      >
        {viewing && (
          <>
            <DetailList
              items={[
                { label: 'Description', value: viewing.description, wide: true },
                { label: 'Responsibilities', value: viewing.responsibilities.length > 0 && <BulletList items={viewing.responsibilities} />, wide: true },
                { label: 'Tools', value: viewing.tools.length > 0 && <TagList tags={viewing.tools} label="Tools" /> },
                { label: 'Skills', value: viewing.skills.length > 0 && <TagList tags={viewing.skills} label="Skills" /> },
                { label: 'Problems', value: viewing.problems, wide: true },
                { label: 'Solutions', value: viewing.solutions, wide: true },
                { label: 'Outcomes', value: viewing.outcomes, wide: true },
                { label: 'Reflection', value: viewing.reflection, wide: true },
                { label: 'Tags', value: viewing.tags.length > 0 && <TagList tags={viewing.tags} />, wide: true },
                { label: 'Last updated', value: formatTimestamp(viewing.updatedAt) },
              ]}
            />
            <RelatedKnowledge collection="internships" record={viewing} />
          </>
        )}
      </RecordViewModal>

      {dialogs.formOpen && <InternshipFormModal record={dialogs.formRecord} onClose={dialogs.closeForm} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="internships"
        record={dialogs.deleting}
        recordNoun="internship"
        recordLabel={dialogs.deleting ? label(dialogs.deleting) : ''}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}
