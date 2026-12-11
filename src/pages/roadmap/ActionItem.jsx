import { ChevronDown, ChevronRight, Coffee } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import ChecklistEditor from '../../components/workspace/ChecklistEditor.jsx'
import { PRIORITIES, getLabel } from '../../data/schema.js'
import { chatTitle } from '../../selectors/coffeeChats.js'
import { doneCount } from '../../selectors/orderedItems.js'
import { recordHref } from '../../selectors/recordLinks.js'
import { startsAfterDue } from '../../selectors/roadmap.js'
import { recordName, recordsByIds } from '../../selectors/taxonomy.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate } from '../../utils/format.js'
import MoveButtons from './MoveButtons.jsx'
import RoadmapStatusSelect from './RoadmapStatusSelect.jsx'
import { t } from '../../i18n/index.js'

const LINKS = [
  ['knowledgeIds', 'knowledgeItems'],
  ['internshipIds', 'internships'],
  ['projectIds', 'projects'],
  ['opportunityIds', 'opportunities'],
]

/**
 * One action on a goal page (V0.3 §3.3; V0.4 FR-RM-04 – FR-RM-07, FR-RM-14):
 * status (with Blocked), priority, start and due dates, estimated hours,
 * a checklist that opens below the action, related records, and the coffee
 * chat it came from.
 */
export default function ActionItem({ action, isFirst, isLast, onEdit, onDelete }) {
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const [open, setOpen] = useState(false)
  const { done, total } = doneCount(action.checklist)
  const checklistId = `action-checklist-${action.id}`

  const saveChecklist = (checklist, message) => {
    const result = updateRecord('roadmapActions', action.id, { checklist })
    if (result.ok) {
      if (message) showToast({ message })
      return true
    }
    if (result.notFound) showToast({ type: 'error', message: t('roadmap.gone') })
    else if (result.errors?.length) showToast({ type: 'error', message: result.errors[0].message })
    return false
  }

  const links = LINKS.flatMap(([field, collection]) => recordsByIds(workspace, collection, action[field]).map((record) => ({ collection, record })))
  const chat = action.coffeeChatId ? workspace.coffeeChats.find((c) => c.id === action.coffeeChatId) : null

  return (
    <li className="action-item">
      <MoveButtons collection="roadmapActions" record={action} isFirst={isFirst} isLast={isLast} />
      <div className="action-main">
        <span className={`action-title${action.status === 'completed' ? ' action-title--done' : ''}`}>{action.title}</span>
        <div className="roadmap-meta">
          <RoadmapStatusSelect collection="roadmapActions" record={action} />
          {action.priority && (
            <span className={`priority-badge priority-badge--${action.priority}`}>
              {t('roadmap.action.priority', { priority: getLabel(PRIORITIES, action.priority) })}
            </span>
          )}
          {action.startDate && <span>{t('roadmap.action.startsOn', { date: formatDate(action.startDate) })}</span>}
          {action.dueDate && <span>{t('roadmap.dueOn', { date: formatDate(action.dueDate) })}</span>}
          {action.estimatedHours !== null && action.estimatedHours !== undefined && (
            <span className="text-muted">{t('roadmap.action.hours', { count: action.estimatedHours })}</span>
          )}
        </div>
        {startsAfterDue(action) && <p className="date-warning">{t('roadmap.form.startsAfterDue')}</p>}
        {action.description && <p className="roadmap-description">{action.description}</p>}
        {links.length > 0 && (
          <ul className="tag-list action-links" aria-label={t('roadmap.action.linksFor', { title: action.title })}>
            {links.map(({ collection, record }) => (
              <li key={record.id}>
                <Link className="tag tag--link" to={recordHref(collection, record.id)}>
                  {recordName(record, collection)}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {chat && (
          <p className="action-source">
            <Coffee size={14} aria-hidden="true" />
            <Link to={`/coffee-chats/${chat.id}`}>{t('roadmap.fromChat', { title: chatTitle(chat) })}</Link>
          </p>
        )}
        <div>
          <Button
            size="sm"
            variant="ghost"
            icon={open ? ChevronDown : ChevronRight}
            aria-expanded={open}
            aria-controls={checklistId}
            onClick={() => setOpen((value) => !value)}
          >
            {total > 0 ? t('roadmap.action.checklistCount', { done, total }) : t('roadmap.action.checklist')}
          </Button>
        </div>
        {open && (
          <div id={checklistId} className="action-checklist">
            <h4 id={`${checklistId}-title`} className="visually-hidden" tabIndex={-1}>
              {t('roadmap.action.checklistFor', { title: action.title })}
            </h4>
            <ChecklistEditor
              items={action.checklist}
              onSave={saveChecklist}
              labels="roadmap.checklist"
              idPrefix={`ac-${action.id}`}
              focusId={`${checklistId}-title`}
            />
          </div>
        )}
      </div>
      <RowActions recordLabel={action.title} onEdit={onEdit} onDelete={onDelete} />
    </li>
  )
}
