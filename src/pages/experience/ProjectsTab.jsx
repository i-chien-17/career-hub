import { FolderKanban, FileDown, Sparkles } from 'lucide-react'
import { useState } from 'react'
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
import PromptBuilderFlow from '../aiPrompt/PromptBuilderFlow.jsx'
import MarkdownExportModal from '../markdownExport/MarkdownExportModal.jsx'
import { useSearchParamState } from '../../hooks/useSearchParamState.js'
import { formatPeriod, sortByPeriod } from '../../selectors/experience.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import ProjectFormModal from './ProjectFormModal.jsx'
import RelatedKnowledge from './RelatedKnowledge.jsx'
import { t } from '../../i18n/index.js'

// Projects have no "ongoing" meaning for a missing end date (02 §B6).
const period = (p) => formatPeriod(p.startDate, p.endDate, { openEndLabel: null })

function ProjectLinks({ project }) {
  if (!project.githubUrl && !project.demoUrl) return <span className="text-muted">—</span>
  return (
    <span className="link-group">
      {project.githubUrl && <ExternalLink href={project.githubUrl}>GitHub</ExternalLink>}
      {project.demoUrl && <ExternalLink href={project.demoUrl}>{t('projects.demo')}</ExternalLink>}
    </span>
  )
}

const tags = (list, label) => list.length > 0 && <TagList tags={list} label={label} />

export default function ProjectsTab() {
  const { workspace } = useWorkspace()
  const [viewId, setViewId] = useSearchParamState('project')
  const dialogs = useRecordDialogs('projects', { view: { id: viewId, setId: setViewId } })
  const [resumeFor, setResumeFor] = useState(null) // record id while the Resume Writing prompt is open (F07)
  const [exportFor, setExportFor] = useState(null) // record id while the Markdown export is open (F08)
  const exporting = exportFor ? (workspace.projects.find((r) => r.id === exportFor) ?? null) : null
  const rows = sortByPeriod(workspace.projects)

  const columns = [
    {
      key: 'name',
      header: t('projects.project'),
      primary: true,
      render: (p) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(p)}>
          {p.name}
        </button>
      ),
    },
    { key: 'category', header: t('fields.common.category') },
    { key: 'period', header: t('experience.columns.period'), render: (p) => period(p) || <span className="text-muted">—</span> },
    { key: 'role', header: t('projects.role') },
    { key: 'links', header: t('projects.links'), render: (p) => <ProjectLinks project={p} /> },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (p) => (
        <RowActions recordLabel={p.name} onView={() => dialogs.openView(p)} onEdit={() => dialogs.openEdit(p)} onDelete={() => dialogs.openDelete(p)} />
      ),
    },
  ]

  const viewing = dialogs.viewing

  return (
    <TabSection
      title={t('experience.tabs.projects')}
      description={t('projects.description')}
      addLabel={t('projects.add')}
      onAdd={dialogs.openCreate}
    >
      <RecordList
        columns={columns}
        rows={rows}
        caption={t('experience.tabs.projects')}
        emptyState={
          <EmptyState
            icon={FolderKanban}
            title={t('projects.emptyTitle')}
            description={t('projects.emptyText')}
            action={
              <Button variant="primary" onClick={dialogs.openCreate}>
                {t('projects.add')}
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
        extraActions={
          viewing && (
            <>
            <Button
              icon={FileDown}
              onClick={() => {
                setExportFor(viewing.id)
                dialogs.closeView()
              }}
            >
              {t('markdownExport.open')}
            </Button>
            <Button
              icon={Sparkles}
              onClick={() => {
                setResumeFor(viewing.id)
                dialogs.closeView()
              }}
            >
              {t('prompts.resumeWriting.button')}
            </Button>
            </>
          )
        }
      >
        {viewing && (
          <>
            <DetailList
              items={[
                { label: t('fields.projects.objective'), value: viewing.objective, wide: true },
                { label: t('fields.projects.contribution'), value: viewing.contribution, wide: true },
                { label: t('fields.projects.methods'), value: tags(viewing.methods, t('fields.projects.methods')) },
                { label: t('fields.projects.tools'), value: tags(viewing.tools, t('fields.projects.tools')) },
                { label: t('fields.projects.skills'), value: tags(viewing.skills, t('fields.projects.skills')) },
                { label: t('fields.projects.results'), value: viewing.results, wide: true },
                { label: t('fields.common.reflection'), value: viewing.reflection, wide: true },
                { label: 'GitHub', value: viewing.githubUrl && <ExternalLink href={viewing.githubUrl} /> },
                { label: t('projects.demo'), value: viewing.demoUrl && <ExternalLink href={viewing.demoUrl} /> },
                { label: t('fields.common.tags'), value: tags(viewing.tags, t('fields.common.tags')), wide: true },
                { label: t('listPage.columns.lastUpdated'), value: formatTimestamp(viewing.updatedAt) },
              ]}
            />
            <RelatedKnowledge collection="projects" record={viewing} />
          </>
        )}
      </RecordViewModal>

      {exporting && <MarkdownExportModal collection="projects" record={exporting} onClose={() => setExportFor(null)} />}
      {resumeFor && (
        <PromptBuilderFlow templateId="resumeWriting" collection="projects" recordId={resumeFor} onClose={() => setResumeFor(null)} />
      )}
      {dialogs.formOpen && <ProjectFormModal record={dialogs.formRecord} onClose={dialogs.closeForm} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="projects"
        record={dialogs.deleting}
        recordLabel={dialogs.deleting?.name}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}
