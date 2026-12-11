import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import EntityPicker from '../../components/workspace/EntityPicker.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import Rich from '../../i18n/Rich.jsx'
import { contactHref, findSimilarContacts } from '../../selectors/contacts.js'
import { suggestEntityFor } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

const URL_FIELDS = ['linkedinUrl', 'personalWebsite', 'portfolioUrl']

/**
 * Add / edit a Contact (V0.4 §4.3.1). Render only while open.
 * record: existing or null. defaults: prefilled values for a new contact
 * (from a coffee chat or an inbox item). note: a line under the title.
 * A similar name shows a hint with a link to the existing contact (FR-CM-09);
 * it never blocks saving, and nothing is merged.
 */
export default function ContactFormModal({ record, defaults, note, onClose, onSaved }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('contacts')
  const form = useRecordForm('contacts', record, { defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const [similar] = findSimilarContacts(workspace, values.name, record?.id)
  const companySuggestion = suggestEntityFor(workspace, 'companies', values.companyName, values.companyId)

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      title={t(editing ? 'contacts.edit' : 'contacts.add')}
      description={note ? `${t('forms.requiredNote')} ${note}` : t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <p className="privacy-note">
        <ShieldAlert size={16} aria-hidden="true" />
        <span>{t('contacts.privacyNote')}</span>
      </p>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('contacts.form.section')}</legend>
        <div className="form-grid">
          <FormField
            label={t('fields.contacts.name')}
            required
            error={errors.name}
            hint={
              similar ? (
                <span role="status">
                  <Rich
                    text={t('contacts.similarHint')}
                    values={{
                      link: (
                        <Link to={contactHref(similar.id)} target="_blank" rel="noopener">
                          {similar.name}
                        </Link>
                      ),
                    }}
                  />
                </span>
              ) : undefined
            }
            className="form-field--wide"
          >
            <input className="input" autoComplete="off" {...bind('name')} />
          </FormField>
          <FormField label={t('fields.contacts.companyName')} hint={t('contacts.form.companyHint')} error={errors.companyName}>
            <input className="input" autoComplete="off" {...bind('companyName')} />
          </FormField>
          <FormField label={t('fields.contacts.jobTitle')} error={errors.jobTitle}>
            <input className="input" autoComplete="off" {...bind('jobTitle')} />
          </FormField>
          <div className="entity-link-field form-field--wide">
            <EntityPicker
              collection="companies"
              label={t('contacts.form.companyLink')}
              hint={t('contacts.form.companyLinkHint')}
              value={values.companyId}
              error={errors.companyId}
              onChange={(id) => setField('companyId', id)}
            />
            {companySuggestion && (
              <p className="entity-suggestion" role="status">
                <span>{t('taxonomy.opportunity.suggest', { noun: t('records.noun.companies'), name: companySuggestion.name })}</span>
                <Button size="sm" onClick={() => setField('companyId', companySuggestion.id)}>
                  {t('taxonomy.opportunity.linkIt')}
                </Button>
              </p>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('contacts.form.linksSection')}</legend>
        <div className="form-grid">
          {URL_FIELDS.map((field) => (
            <FormField key={field} label={t(`fields.contacts.${field}`)} error={errors[field]} className="form-field--wide">
              <input className="input" type="url" inputMode="url" placeholder="https://" autoComplete="off" {...bind(field)} />
            </FormField>
          ))}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">{t('forms.sections.notesAndTags')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.common.notes')} error={errors.notes} className="form-field--wide">
            <textarea className="textarea" rows={4} {...bind('notes')} />
          </FormField>
          <FormField label={t('fields.common.tags')} hint={t('forms.tagsHint')} error={errors.tags} className="form-field--wide">
            <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
          </FormField>
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
