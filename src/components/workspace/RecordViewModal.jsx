import { Pencil, Trash2 } from 'lucide-react'
import Button from '../ui/Button.jsx'
import Modal from '../ui/Modal.jsx'
import { t } from '../../i18n/index.js'

/**
 * Read-only record view in a large scrollable modal (03 §2.3: long-form
 * records may use a larger scrollable panel), with Edit / Delete / Close.
 * `extraActions` renders before Close (e.g. Prepare for Publishing).
 */
export default function RecordViewModal({ record, title, description, onClose, onEdit, onDelete, extraActions, children }) {
  return (
    <Modal
      open={Boolean(record)}
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
      footer={
        <>
          <Button variant="ghost-danger" icon={Trash2} onClick={() => onDelete(record)} className="modal-footer-start">
            {t('common.delete')}
          </Button>
          {extraActions}
          <Button onClick={onClose}>{t('common.close')}</Button>
          <Button variant="primary" icon={Pencil} onClick={() => onEdit(record)}>
            {t('common.edit')}
          </Button>
        </>
      }
    >
      {record && children}
    </Modal>
  )
}
