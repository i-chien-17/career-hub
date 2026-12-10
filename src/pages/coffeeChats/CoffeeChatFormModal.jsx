import { ShieldAlert } from 'lucide-react'
import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { COFFEE_CHAT_STATUSES, MEETING_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

/**
 * Add / edit a coffee chat (V0.3 §3.4 B). Render only while open.
 * Questions and answers are managed on the details page; this form keeps
 * them as they are. Shows the privacy reminder (§3.4 D).
 */
export default function CoffeeChatFormModal({ record, onSaved, onClose }) {
  const save = useSaveRecord('coffeeChats')
  const form = useRecordForm('coffeeChats', record)
  const { bind, errors } = form
  const editing = Boolean(record)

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
    </RecordFormModal>
  )
}
