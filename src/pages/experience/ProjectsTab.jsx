import { FolderKanban } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import TagList from '../../components/ui/TagList.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import RecordViewModal from '../../components/workspace/RecordViewModal.jsx'
import TabSection from '../../components/workspace/TabSection.jsx'
import { useRecordDialogs } from '../../hooks/useRecordDialogs.js'
import { useSearchParamState } from '../../hooks/useSearchParamState.js'
import { formatPeriod, sortByPeriod } from '../../selectors/experience.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import ProjectFormModal from './ProjectFormModal.jsx'
import RelatedKnowledge from './RelatedKnowledge.jsx'

// Projects have no "ongoing" meaning for a missing end date (02 §B6).
const period = (p) => formatPeriod(p.startDate, p.endDate, { openEndLabel: null })

function ProjectLinks({ project }) {
  if (!project.githubUrl && !project.demoUrl) return <span className="text-muted">—</span>
  return (
    <span className="link-group">
      {project.githubUrl && <ExternalLink href={project.githubUrl}>GitHub</ExternalLink>}
      {project.demoUrl && <ExternalLink href={project.demoUrl}>Demo</ExternalLink>}
    </span>
  )
}

const tags = (list, label) => list.length > 0 && <TagList tags={list} label={label} />

export default function ProjectsTab() {
  const { workspace } = useWorkspace()
  const [viewId, setViewId] = useSearchParamState('project')
  const dialogs = useRecordDialogs('projects', { view: { id: viewId, setId: setViewId } })
  const rows = sortByPeriod(workspace.projects)

  const columns = [
    {
      key: 'name',
      header: 'Project',
      primary: true,
      render: (p) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(p)}>
          {p.name}
        </button>
      ),
    },
    { key: 'category', header: 'Category' },
    { key: 'period', header: 'Period', render: (p) => period(p) || <span className="text-muted">—</span> },
    { key: 'role', header: 'Role' },
    { key: 'links', header: 'Links', render: (p) => <ProjectLinks project={p} /> },
    {
      key: 'actions',
      header: 'Actions',
      actions: true,
      render: (p) => (
        <RowActions recordLabel={p.name} onView={() => dialogs.openView(p)} onEdit={() => dialogs.openEdit(p)} onDelete={() => dialogs.openDelete(p)} />
      ),
    },
  ]

  const viewing = dialogs.viewing

  return (
    <TabSection
      title="Projects"
      description="Course, side, and competition projects with your role and results."
      addLabel="Add Project"
      onAdd={dialogs.openCreate}
    >
      <RecordList
        columns={columns}
        rows={rows}
        caption="Projects"
        emptyState={
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Add a project to record your contribution, methods, and results."
            action={
              <Button variant="primary" onClick={dialogs.openCreate}>
                Add Project
              </Button>
            }
          />
        }
      />

      <RecordViewModal
        record={viewing}
        title={viewing?.name}
        description={viewing ? [viewing.category, viewing.role, period(viewing)].filter(Boolean).join(' · ') : undefined}
        onClose={dialogs.closeView}
        onEdit={dialogs.openEdit}
        onDelete={dialogs.openDelete}
      >
        {viewing && (
          <>
            <DetailList
              items={[
                { label: 'Objective', value: viewing.objective, wide: true },
                { label: 'Contribution', value: viewing.contribution, wide: true },
                { label: 'Methods', value: tags(viewing.methods, 'Methods') },
                { label: 'Tools', value: tags(viewing.tools, 'Tools') },
                { label: 'Skills', value: tags(viewing.skills, 'Skills') },
                { label: 'Results', value: viewing.results, wide: true },
                { label: 'Reflection', value: viewing.reflection, wide: true },
                { label: 'GitHub', value: viewing.githubUrl && <ExternalLink href={viewing.githubUrl} /> },
                { label: 'Demo', value: viewing.demoUrl && <ExternalLink href={viewing.demoUrl} /> },
                { label: 'Tags', value: tags(viewing.tags, 'Tags'), wide: true },
                { label: 'Last updated', value: formatTimestamp(viewing.updatedAt) },
              ]}
            />
            <RelatedKnowledge collection="projects" record={viewing} />
          </>
        )}
      </RecordViewModal>

      {dialogs.formOpen && <ProjectFormModal record={dialogs.formRecord} onClose={dialogs.closeForm} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="projects"
        record={dialogs.deleting}
        recordNoun="project"
        recordLabel={dialogs.deleting?.name}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}
