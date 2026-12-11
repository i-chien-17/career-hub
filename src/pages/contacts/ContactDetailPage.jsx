import { ArrowLeft, FileSearch, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import DetailList from '../../components/ui/DetailList.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import TagList from '../../components/ui/TagList.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import { COFFEE_CHAT_STATUSES, getLabel } from '../../data/schema.js'
import { chatTitle } from '../../selectors/coffeeChats.js'
import { contactChats, snapshotFromContact } from '../../selectors/contacts.js'
import { taxonomyHref } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { formatDate, formatTimestamp } from '../../utils/format.js'
import CoffeeChatFormModal from '../coffeeChats/CoffeeChatFormModal.jsx'
import ContactFormModal from './ContactFormModal.jsx'
import { t } from '../../i18n/index.js'

const LIST_HREF = '/contacts'
const URL_FIELDS = ['linkedinUrl', 'personalWebsite', 'portfolioUrl']

/** Contact details with the coffee chats linked to it (V0.4 FR-CM-01, FR-CM-04). */
export default function ContactDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  const [dialog, setDialog] = useState(null) // 'edit' | 'delete' | 'chat'

  const contact = workspace.contacts.find((c) => c.id === id)

  if (!contact) {
    return (
      <>
        <PageHeader title={t('pageTitles.contactDetails')} />
        <div className="card">
          <EmptyState
            icon={FileSearch}
            title={t('contacts.detail.notFound')}
            description={t('detail.notFoundText')}
            action={
              <Link className="btn btn--secondary btn--md" to={LIST_HREF}>
                {t('contacts.detail.back')}
              </Link>
            }
          />
        </div>
      </>
    )
  }

  const company = workspace.companies.find((c) => c.id === contact.companyId)
  const chats = contactChats(workspace, contact.id)
  const links = URL_FIELDS.filter((field) => contact[field])
  const close = () => setDialog(null)

  return (
    <>
      <Link className="back-link" to={LIST_HREF}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('contacts.title')}
      </Link>

      <PageHeader
        title={contact.name}
        description={[contact.jobTitle, contact.companyName || company?.name].filter(Boolean).join(' · ')}
        actions={
          <>
            <Button icon={Pencil} onClick={() => setDialog('edit')}>
              {t('common.edit')}
            </Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDialog('delete')}>
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="detail-layout detail-layout--stack">
        <section className="card detail-section" aria-labelledby="contact-details">
          <h2 id="contact-details" className="section-title">
            {t('contacts.detail.details')}
          </h2>
          <DetailList
            items={[
              { label: t('fields.contacts.companyName'), value: contact.companyName },
              {
                label: t('contacts.detail.linkedCompany'),
                value: company && (
                  <Link className="tag tag--link" to={taxonomyHref('companies', company.id)}>
                    {company.name}
                  </Link>
                ),
              },
              { label: t('fields.contacts.jobTitle'), value: contact.jobTitle },
              { label: t('fields.common.notes'), value: contact.notes, wide: true },
              { label: t('fields.common.tags'), value: contact.tags.length > 0 && <TagList tags={contact.tags} />, wide: true },
            ]}
          />
        </section>

        <section className="card detail-section" aria-labelledby="contact-links">
          <h2 id="contact-links" className="section-title">
            {t('contacts.detail.links')}
          </h2>
          {links.length === 0 ? (
            <p className="text-muted">{t('contacts.detail.noLinks')}</p>
          ) : (
            <DetailList items={links.map((field) => ({ label: t(`fields.contacts.${field}`), value: <ExternalLink href={contact[field]} />, wide: true }))} />
          )}
        </section>

        <section className="card detail-section" aria-labelledby="contact-chats">
          <div className="section-heading-row">
            <h2 id="contact-chats" className="section-title">
              {t('contacts.detail.chats')}
              {chats.length > 0 && <span className="section-title-meta">{chats.length}</span>}
            </h2>
            <Button icon={Plus} onClick={() => setDialog('chat')}>
              {t('contacts.detail.newChat')}
            </Button>
          </div>
          {chats.length === 0 ? (
            <p className="text-muted">{t('contacts.detail.chatsEmpty')}</p>
          ) : (
            <ul className="related-list">
              {chats.map((chat) => (
                <li key={chat.id}>
                  <Link className="related-title" to={`/coffee-chats/${chat.id}`}>
                    {chatTitle(chat)}
                  </Link>
                  <span className="text-muted">
                    {[formatDate(chat.meetingDate), getLabel(COFFEE_CHAT_STATUSES, chat.status)].join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="record-timestamps text-muted">
        {t('detail.timestamps', { created: formatTimestamp(contact.createdAt), updated: formatTimestamp(contact.updatedAt) })}
      </p>

      {dialog === 'edit' && <ContactFormModal record={contact} onClose={close} />}
      {dialog === 'chat' && (
        <CoffeeChatFormModal
          record={null}
          defaults={{
            contactId: contact.id,
            ...snapshotFromContact(workspace, contact),
            ...(contact.companyId ? { companyId: contact.companyId } : {}),
          }}
          onSaved={(saved) => navigate(`/coffee-chats/${saved.id}`)}
          onClose={close}
        />
      )}

      <DeleteRecordDialog
        open={dialog === 'delete'}
        collection="contacts"
        record={contact}
        recordLabel={contact.name}
        onCancel={close}
        onDeleted={() => navigate(LIST_HREF, { replace: true })}
      />
    </>
  )
}
