import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { snapshotChanges, snapshotFromContact, suggestContactForChat } from '../../selectors/contacts.js'
import { entityOptions } from '../../selectors/taxonomy.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * "Link Existing Contact" on a coffee chat (V0.4 FR-CM-10). The chat keeps
 * its recorded name, company, and job title; only empty ones are filled in
 * from the contact. A contact with a similar name is preselected.
 */
export default function LinkContactModal({ chat, onClose }) {
  const { workspace, updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const options = entityOptions(workspace, 'contacts')
  const [contactId, setContactId] = useState(() => suggestContactForChat(workspace, chat)?.id ?? '')
  const [error, setError] = useState('')

  const submit = (event) => {
    event.preventDefault()
    const contact = workspace.contacts.find((c) => c.id === contactId)
    if (!contact) {
      setError(t('coffeeChats.contact.chooseRequired'))
      return
    }
    const { fill } = snapshotChanges(chat, snapshotFromContact(workspace, contact))
    const changes = { contactId: contact.id, ...fill, ...(contact.companyId && !chat.companyId ? { companyId: contact.companyId } : {}) }
    const result = updateRecord('coffeeChats', chat.id, changes)
    if (result.ok) {
      showToast({ message: t('coffeeChats.contact.linked', { name: contact.name }) })
      onClose()
    } else if (result.notFound) {
      showToast({ type: 'error', message: t('coffeeChats.gone') })
      onClose()
    } else {
      setError(result.errors?.[0]?.message ?? result.message ?? '')
    }
  }

  return (
    <Modal
      open
      size="sm"
      title={t('coffeeChats.contact.linkTitle')}
      description={t('coffeeChats.contact.linkDescription')}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          {options.length > 0 && (
            <Button variant="primary" type="submit" form="link-contact-form">
              {t('coffeeChats.contact.linkSubmit')}
            </Button>
          )}
        </>
      }
    >
      {options.length === 0 ? (
        <p className="text-muted">{t('coffeeChats.contact.noContacts')}</p>
      ) : (
        <form id="link-contact-form" noValidate onSubmit={submit}>
          <FormField label={t('fields.coffeeChats.contactId')} required error={error}>
            <select
              className="select"
              value={contactId}
              onChange={(event) => {
                setContactId(event.target.value)
                setError('')
              }}
            >
              <option value="">{t('taxonomy.picker.none')}</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
        </form>
      )}
    </Modal>
  )
}
