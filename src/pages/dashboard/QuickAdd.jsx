import { BookOpen, Briefcase, Building2, CalendarPlus, FolderKanban, Inbox, MessagesSquare, Presentation } from 'lucide-react'
import Modal from '../../components/ui/Modal.jsx'

const QUICK_ADD_OPTIONS = [
  { key: 'opportunity', label: 'Opportunity', icon: Briefcase },
  { key: 'knowledge', label: 'Knowledge Item', icon: BookOpen },
  { key: 'internship', label: 'Internship', icon: Building2 },
  { key: 'project', label: 'Project', icon: FolderKanban },
  { key: 'review', label: 'Review', icon: MessagesSquare },
  { key: 'event', label: 'Calendar Event', icon: CalendarPlus },
  { key: 'enterpriseEvent', label: 'Enterprise Event', icon: Presentation },
  { key: 'inbox', label: 'Inbox Item', icon: Inbox },
]

/** Quick Add chooser (03 §3.1). `onChoose(key)` opens that record's form. */
export default function QuickAdd({ open, onClose, onChoose }) {
  return (
    <Modal open={open} onClose={onClose} title="Quick Add" description="What would you like to add?" size="sm">
      <ul className="quick-add-list">
        {QUICK_ADD_OPTIONS.map(({ key, label, icon: Icon }) => (
          <li key={key}>
            <button type="button" className="quick-add-option" onClick={() => onChoose(key)}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
