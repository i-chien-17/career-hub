import { BookOpen, Briefcase, Building2, CalendarPlus, FolderKanban, Inbox, MessagesSquare, Presentation, Sparkles } from 'lucide-react'
import Modal from '../../components/ui/Modal.jsx'
import { t } from '../../i18n/index.js'

const QUICK_ADD_OPTIONS = [
  { key: 'opportunity', icon: Briefcase },
  { key: 'knowledge', icon: BookOpen },
  { key: 'internship', icon: Building2 },
  { key: 'project', icon: FolderKanban },
  { key: 'review', icon: MessagesSquare },
  { key: 'event', icon: CalendarPlus },
  { key: 'enterpriseEvent', icon: Presentation },
  { key: 'inbox', icon: Inbox },
  { key: 'aiImport', icon: Sparkles },
]

/** Quick Add chooser (03 §3.1). `onChoose(key)` opens that record's form. */
export default function QuickAdd({ open, onClose, onChoose }) {
  return (
    <Modal open={open} onClose={onClose} title={t('quickAdd.title')} description={t('quickAdd.description')} size="sm">
      <ul className="quick-add-list">
        {QUICK_ADD_OPTIONS.map(({ key, icon: Icon }) => (
          <li key={key}>
            <button type="button" className="quick-add-option" onClick={() => onChoose(key)}>
              <Icon size={18} aria-hidden="true" />
              {t(`quickAdd.options.${key}`)}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
