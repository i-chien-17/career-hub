import FormField from '../../components/ui/FormField.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { PROFILE_TYPES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { t } from '../../i18n/index.js'

/** Add / edit career profile link (03 §3.4). Render only while open. record: existing or null. */
export default function ProfileItemFormModal({ record, onClose }) {
  const save = useSaveRecord('profileItems')
  const form = useRecordForm('profileItems', record)
  const { bind, errors } = form
  const editing = Boolean(record)

  return (
    <RecordFormModal
      open
      size="md"
      title={editing ? t('profile.edit') : t('profile.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={() => save(form, record) && onClose()}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField label={t('fields.common.type')} required error={errors.type}>
          <select className="select" {...bind('type')}>
            <option value="">{t('forms.selectType')}</option>
            {PROFILE_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label={t('fields.common.title')} required hint={t('profile.titleHint')} error={errors.title}>
          <input className="input" autoComplete="off" {...bind('title')} />
        </FormField>
        <FormField label={t('fields.common.url')} error={errors.url} className="form-field--wide">
          <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('url')} />
        </FormField>
        <FormField label={t('fields.common.description')} error={errors.description} className="form-field--wide">
          <textarea className="textarea" rows={3} {...bind('description')} />
        </FormField>
      </div>
    </RecordFormModal>
  )
}
