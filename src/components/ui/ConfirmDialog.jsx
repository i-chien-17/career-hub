import { useRef } from 'react'
import Button from './Button.jsx'
import Modal from './Modal.jsx'
import { t } from '../../i18n/index.js'

/**
 * Confirmation for destructive or important actions (03_UI_Spec §2.3).
 * Focus starts on Cancel so pressing Enter does not confirm by accident.
 * Backdrop clicks do not close it; Esc and Cancel do.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = t('common.confirm'),
  cancelLabel = t('common.cancel'),
  variant = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null)

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      initialFocusRef={cancelRef}
      closeOnBackdrop={false}
      footer={
        <>
          <Button ref={cancelRef} onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {typeof message === 'string' ? <p>{message}</p> : message}
    </Modal>
  )
}
