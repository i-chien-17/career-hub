import { ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import EntityPicker from '../../components/workspace/EntityPicker.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { COFFEE_CHAT_STATUSES, MEETING_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { snapshotChanges, snapshotFromContact } from '../../selectors/contacts.js'
import { suggestEntityFor } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

const MULTILINE = ['keyTakeaways']

/**
 * Add / edit a coffee chat (V0.3 §3.4 B; V0.4 §4.5). Render only while open.
 * defaults: prefilled values for a new chat (e.g. from a contact's page).
 *
 * Questions, answers, and follow-ups are managed on the details page; this
 * form keeps them as they are. Shows the privacy reminder (§3.4 D).
 *
 * Contact (FR-CM-05/06): choosing a contact fills the empty name, company,
 * and job title fields (the meeting-time snapshot). Fields that already hold
 * something different are only replaced when the user asks, so an older
 * chat keeps what was recorded at the meeting.
 */
export default function CoffeeChatFormModal({ record, defaults, onSaved, onClose }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('coffeeChats')
  const form = useRecordForm('coffeeChats', record, { multiline: MULTILINE, defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const [pickedContact, setPickedContact] = useState(false)

  const contact = values.contactId ? workspace.contacts.find((c) => c.id === values.contactId) : null
  const replace = pickedContact && contact ? snapshotChanges(values, snapshotFromContact(workspace, contact)).replace : {}
  const replaceFields = Object.keys(replace)

  const chooseContact = (id) => {
    setField('contactId', id)
    setPickedContact(Boolean(id))
    // The picker may have just created this contact, so read it from the latest workspace on the next render.
    const chosen = id ? workspace.contacts.find((c) => c.id === id) : null
    if (chosen) applyFill(chosen)
  }

  const applyFill = (chosen) => {
    const { fill } = snapshotChanges(values, snapshotFromContact(workspace, chosen))
    for (const [field, value] of Object.entries(fill)) setField(field, value)
    if (chosen.companyId && !values.companyId) setField('companyId', chosen.companyId)
  }

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      title={editing ? t('coffeeChats.edit') : t('coffeeChats.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <p className="privacy-note">
        <ShieldAlert size={16} aria-hidden="true" />
        <span>{t('coffeeChats.privacyNote')}</span>
      </p>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('coffeeChats.form.section')}</legend>
        <div className="form-grid">
          <div className="entity-link-field form-field--wide">
            <EntityPicker
              collection="contacts"
              label={t('fields.coffeeChats.contactId')}
              hint={t('coffeeChats.form.contactPickerHint')}
              value={values.contactId}
              error={errors.contactId}
              onChange={chooseContact}
              onCreated={applyFill}
            />
            {replaceFields.length > 0 && (
              <div className="entity-suggestion snapshot-diff" role="status">
                <p>{t('coffeeChats.form.snapshotDiffers')}</p>
                <ul>
                  {replaceFields.map((field) => (
                    <li key={field}>
                      {t('coffeeChats.form.snapshotChange', { field: t(`fields.coffeeChats.${field}`), from: values[field], to: replace[field] })}
                    </li>
                  ))}
                </ul>
                <Button size="sm" onClick={() => Object.entries(replace).forEach(([field, value]) => setField(field, value))}>
                  {t('coffeeChats.form.useContactDetails')}
                </Button>
              </div>
            )}
          </div>
          <FormField label={t('fields.coffeeChats.contactName')} hint={t('coffeeChats.form.contactHint')} error={errors.contactName}>
            <input className="input" autoComplete="off" {...bind('contactName')} />
          </FormField>
          <FormField label={t('fields.coffeeChats.company')} error={errors.company}>
            <input className="input" autoComplete="off" {...bind('company')} />
          </FormField>
          <FormField label={t('fields.coffeeChats.jobTitle')} error={errors.jobTitle}>
            <input className="input" autoComplete="off" {...bind('jobTitle')} />
          </FormField>
          <FormField label={t('fields.coffeeChats.meetingType')} error={errors.meetingType}>
            <select className="select" {...bind('meetingType')}>
              <option value="">{t('coffeeChats.form.meetingTypeNone')}</option>
              {MEETING_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t('fields.coffeeChats.meetingDate')} required error={errors.meetingDate}>
            <input className="input" type="date" {...bind('meetingDate')} />
          </FormField>
          <FormField label={t('fields.coffeeChats.meetingTime')} hint={t('forms.optionalHint')} error={errors.meetingTime}>
            <input className="input" type="time" {...bind('meetingTime')} />
          </FormField>
          <FormField label={t('fields.coffeeChats.status')} error={errors.status}>
            <select className="select" {...bind('status')}>
              {COFFEE_CHAT_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('coffeeChats.form.notesSection')}</legend>
        <div className="form-grid">
          <FormField
            label={t('fields.coffeeChats.generalNotes')}
            hint={t('coffeeChats.form.generalNotesHint')}
            error={errors.generalNotes}
            className="form-field--wide"
          >
            <textarea className="textarea" rows={5} {...bind('generalNotes')} />
          </FormField>
          <FormField
            label={t('fields.coffeeChats.keyTakeaways')}
            hint={t('coffeeChats.form.keyTakeawaysHint')}
            error={errors.keyTakeaways}
            className="form-field--wide"
          >
            <textarea className="textarea" rows={3} {...bind('keyTakeaways')} />
          </FormField>
          <FormField
            label={t('fields.coffeeChats.reflection')}
            hint={t('coffeeChats.form.reflectionHint')}
            error={errors.reflection}
            className="form-field--wide"
          >
            <textarea className="textarea" rows={4} {...bind('reflection')} />
          </FormField>
          <FormField
            label={t('fields.coffeeChats.followUpActions')}
            hint={t('coffeeChats.form.followUpHint')}
            error={errors.followUpActions}
            className="form-field--wide"
          >
            <textarea className="textarea" rows={3} {...bind('followUpActions')} />
          </FormField>
        </div>
      </fieldset>

      {/* V0.4 FR-CH-06: optional links; the company and job title text above stay as recorded. */}
      <fieldset className="form-section">
        <legend className="form-section-title">{t('coffeeChats.form.linksSection')}</legend>
        <p className="form-hint">{t('coffeeChats.form.linksHint')}</p>
        <div className="form-grid">
          {[
            ['companies', 'companyId', values.company],
            ['roles', 'roleId', values.jobTitle],
          ].map(([collection, field, text]) => {
            const suggestion = suggestEntityFor(workspace, collection, text, values[field])
            return (
              <div key={field} className="entity-link-field">
                <EntityPicker
                  collection={collection}
                  label={t(`fields.coffeeChats.${field}`)}
                  value={values[field]}
                  error={errors[field]}
                  onChange={(id) => setField(field, id)}
                />
                {suggestion && (
                  <p className="entity-suggestion" role="status">
                    <span>{t('taxonomy.opportunity.suggest', { noun: t(`records.noun.${collection}`), name: suggestion.name })}</span>
                    <Button size="sm" onClick={() => setField(field, suggestion.id)}>
                      {t('taxonomy.opportunity.linkIt')}
                    </Button>
                  </p>
                )}
              </div>
            )
          })}
          <EntityPicker
            collection="knowledgeItems"
            multiple
            creatable={false}
            label={t('fields.coffeeChats.knowledgeIds')}
            value={values.knowledgeIds}
            error={errors.knowledgeIds}
            onChange={(ids) => setField('knowledgeIds', ids)}
          />
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
