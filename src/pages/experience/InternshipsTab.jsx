import { Building2, FileDown, Sparkles } from 'lucide-react'
import { useState } from 'react'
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
import PromptBuilderFlow from '../aiPrompt/PromptBuilderFlow.jsx'
import MarkdownExportModal from '../markdownExport/MarkdownExportModal.jsx'
import { useSearchParamState } from '../../hooks/useSearchParamState.js'
import { formatPeriod, mergeUnique, sortByPeriod } from '../../selectors/experience.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatTimestamp } from '../../utils/format.js'
import InternshipFormModal from './InternshipFormModal.jsx'
import RelatedKnowledge from './RelatedKnowledge.jsx'
import { t } from '../../i18n/index.js'

const label = (i) => `${i.company} · ${i.position}`

export default function InternshipsTab() {
  const { workspace } = useWorkspace()
  const [viewId, setViewId] = useSearchParamState('internship')
  const dialogs = useRecordDialogs('internships', { view: { id: viewId, setId: setViewId } })
  const [resumeFor, setResumeFor] = useState(null) // record id while the Resume Writing prompt is open (F07)
  const [exportFor, setExportFor] = useState(null) // record id while the Markdown export is open (F08)
  const exporting = exportFor ? (workspace.internships.find((r) => r.id === exportFor) ?? null) : null
  const rows = sortByPeriod(workspace.internships)

  const columns = [
    {
      key: 'company',
      header: t('experience.columns.companyPosition'),
      primary: true,
      render: (i) => (
        <button type="button" className="link-button record-link" onClick={() => dialogs.openView(i)}>
          <span>{i.company}</span>
          <span className="record-subtitle">{i.position}</span>
        </button>
      ),
    },
    { key: 'period', header: t('experience.columns.period'), render: (i) => formatPeriod(i.startDate, i.endDate) || <span className="text-muted">—</span> },
    {
      key: 'skills',
      header: t('internships.keywords'),
      render: (i) => {
        // Tools and skills combined, duplicates removed (case-insensitive).
        const keywords = mergeUnique(i.tools, i.skills)
        return keywords.length ? <TagList tags={keywords} max={4} label={t('internships.keywordsFor', { name: label(i) })} /> : <span className="text-muted">—</span>
      },
    },
    { key: 'updatedAt', header: t('listPage.columns.lastUpdated'), render: (i) => formatTimestamp(i.updatedAt) },
    {
      key: 'actions',
      header: t('listPage.columns.actions'),
      actions: true,
      render: (i) => (
        <RowActions recordLabel={label(i)} onView={() => dialogs.openView(i)} onEdit={() => dialogs.openEdit(i)} onDelete={() => dialogs.openDelete(i)} />
      ),
    },
  ]

  const viewing = dialogs.viewing

  return (
    <TabSection
      title={t('experience.tabs.internships')}
      description={t('internships.description')}
      addLabel={t('internships.add')}
      onAdd={dialogs.openCreate}
    >
      <RecordList
        columns={columns}
        rows={rows}
        caption={t('experience.tabs.internships')}
        emptyState={
          <EmptyState
            icon={Building2}
            title={t('internships.emptyTitle')}
            description={t('internships.emptyText')}
            action={
              <Button variant="primary" onClick={dialogs.openCreate}>
                {t('internships.add')}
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
                { label: t('fields.common.description'), value: viewing.description, wide: true },
                { label: t('fields.internships.responsibilities'), value: viewing.responsibilities.length > 0 && <BulletList items={viewing.responsibilities} />, wide: true },
                { label: t('fields.internships.tools'), value: viewing.tools.length > 0 && <TagList tags={viewing.tools} label={t('fields.internships.tools')} /> },
                { label: t('fields.internships.skills'), value: viewing.skills.length > 0 && <TagList tags={viewing.skills} label={t('fields.internships.skills')} /> },
                { label: t('fields.internships.problems'), value: viewing.problems, wide: true },
                { label: t('fields.internships.solutions'), value: viewing.solutions, wide: true },
                { label: t('fields.internships.outcomes'), value: viewing.outcomes, wide: true },
                { label: t('fields.common.reflection'), value: viewing.reflection, wide: true },
                { label: t('fields.common.tags'), value: viewing.tags.length > 0 && <TagList tags={viewing.tags} />, wide: true },
                { label: t('listPage.columns.lastUpdated'), value: formatTimestamp(viewing.updatedAt) },
              ]}
            />
            <RelatedKnowledge collection="internships" record={viewing} />
          </>
        )}
      </RecordViewModal>

      {exporting && <MarkdownExportModal collection="internships" record={exporting} onClose={() => setExportFor(null)} />}
      {resumeFor && (
        <PromptBuilderFlow templateId="resumeWriting" collection="internships" recordId={resumeFor} onClose={() => setResumeFor(null)} />
      )}
      {dialogs.formOpen && <InternshipFormModal record={dialogs.formRecord} onClose={dialogs.closeForm} />}

      <DeleteRecordDialog
        open={Boolean(dialogs.deleting)}
        collection="internships"
        record={dialogs.deleting}
        recordLabel={dialogs.deleting ? label(dialogs.deleting) : ''}
        onCancel={dialogs.closeDelete}
        onDeleted={dialogs.closeDelete}
      />
    </TabSection>
  )
}
