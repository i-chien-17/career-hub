import { useId } from 'react'
import Button from '../ui/Button.jsx'
import FormErrorSummary from '../ui/FormErrorSummary.jsx'
import Modal from '../ui/Modal.jsx'
import ExternalChangeNotice from './ExternalChangeNotice.jsx'
import { t } from '../../i18n/index.js'

/**
 * Modal wrapper for create/edit forms (03 §2.3):
 * - backdrop clicks do not close it (avoid losing typed input); Esc and Cancel do;
 * - error summary at the top only when needed;
 * - notice when another tab changes the workspace while the form is open.
 *
 * `form` comes from useRecordForm; `onSubmit` is called with no arguments.
 */
export default function RecordFormModal({ open, title, description, form, editing, submitLabel, onSubmit, onClose, size = 'lg', children }) {
  const formId = useId()

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size={size}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" form={formId}>
            {submitLabel ?? (editing ? t('common.saveChanges') : t('common.save'))}
          </Button>
        </>
      }
    >
      <form id={formId} ref={form.formRef} className="record-form" noValidate onSubmit={handleSubmit}>
        <ExternalChangeNotice editing={editing} />
        <FormErrorSummary errors={form.errors} message={form.message} />
        {children}
      </form>
    </Modal>
  )
}
