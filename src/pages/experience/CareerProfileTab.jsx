import { Link2 } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import TabSection from '../../components/workspace/TabSection.jsx'
import { PROFILE_TYPES, getLabel } from '../../data/schema.js'
import { useRecordDialogs } from '../../hooks/useRecordDialogs.js'
import { sortProfileItems } from '../../selectors/experience.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import ProfileItemFormModal from './ProfileItemFormModal.jsx'

/** Links to portfolio, GitHub, LinkedIn, website, certificates, and other assets (03 §3.4). */
export default function CareerProfileTab() {
  const { workspace } = useWorkspace()
  const dialogs = useRecordDialogs('profileItems')
  const rows = sortProfileItems(workspace.profileItems)

  const columns = [
    { key: 'title', header: 'Title', primary: true },
    { key: 'type', header: 'Type', render: (p) => getLabel(PROFILE_TYPES, p.type) },
    { key: 'url', header: 'Link', render: (p) => (p.url ? <ExternalLink href={p.url} /> : <span className="text-muted">—</span>) },
    {
      key: 'description',
      header: 'Description',
      render: (p) => (p.description ? <span className="cell-clamp">{p.description}</span> : <span className="text-muted">—</span>),
    },
    { key: 'updatedAt', header: 'Updated', render: (p) => formatTimestamp(p.updatedAt) },
    {
      key: 'actions',
      header: 'Actions',
      actions: true,
      render: (p) => <RowActions recordLabel={p.title} onEdit={() => dialogs.openEdit(p)} onDelete={() => dialogs.openDelete(p)} />,
    },
  ]

  return (
    <TabSection
      title="Career Profile"
      description="Portfolio, GitHub, LinkedIn, personal website, certificates, and other career assets."
      addLabel="Add Profile Item"
      onAdd={dialogs.openCreate}
    >
      <RecordList
        columns={columns}
        rows={rows}
        caption="Career profile items"
        emptyState={
          <EmptyState
            icon={Link2}
            title="No profile items yet"
            description="Add links you share with employers, such as your portfolio or LinkedIn."
            action={
              <Button variant="primary" onClick={dialogs.openCreate}>
                Add Profile Item
              </Button>
            }
          />
        }
      />

      {dialogs.formOpen && <ProfileItemFormModal record={dialogs.formRecord} onClose={dialogs.closeForm} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="profileItems"
        record={dialogs.deleting}
        recordNoun="profile item"
        recordLabel={dialogs.deleting?.title}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}
