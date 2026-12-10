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
import { t } from '../../i18n/index.js'

/** Links to portfolio, GitHub, LinkedIn, website, certificates, and other assets (03 §3.4). */
export default function CareerProfileTab() {
  const { workspace } = useWorkspace()
  const dialogs = useRecordDialogs('profileItems')
  const rows = sortProfileItems(workspace.profileItems)

  const columns = [
    { key: 'title', header: t('fields.common.title'), primary: true },
    { key: 'type', header: t('fields.common.type'), render: (p) => getLabel(PROFILE_TYPES, p.type) },
    { key: 'url', header: t('common.link'), render: (p) => (p.url ? <ExternalLink href={p.url} /> : <span className="text-muted">—</span>) },
    {
      key: 'description',
      header: t('fields.common.description'),
      render: (p) => (p.description ? <span className="cell-clamp">{p.description}</span> : <span className="text-muted">—</span>),
    },
    { key: 'updatedAt', header: t('profile.updated'), render: (p) => formatTimestamp(p.updatedAt) },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (p) => <RowActions recordLabel={p.title} onEdit={() => dialogs.openEdit(p)} onDelete={() => dialogs.openDelete(p)} />,
    },
  ]

  return (
    <TabSection
      title={t('experience.tabs.profile')}
      description={t('profile.description')}
      addLabel={t('profile.add')}
      onAdd={dialogs.openCreate}
    >
      <RecordList
        columns={columns}
        rows={rows}
        caption={t('profile.caption')}
        emptyState={
          <EmptyState
            icon={Link2}
            title={t('profile.emptyTitle')}
            description={t('profile.emptyText')}
            action={
              <Button variant="primary" onClick={dialogs.openCreate}>
                {t('profile.add')}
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
        recordLabel={dialogs.deleting?.title}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}
